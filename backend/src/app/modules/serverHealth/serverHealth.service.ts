import os from 'os';
import mongoose from 'mongoose';
import { redisConnection } from '../../../DB/bullConnection';

const formatBytes = (bytes: number) => {
     return {
          bytes,
          GB: +(bytes / 1024 / 1024 / 1024).toFixed(2),
          MB: +(bytes / 1024 / 1024).toFixed(0),
     };
};

const formatUptime = (seconds: number) => {
     const days = Math.floor(seconds / 86400);
     seconds %= 86400;
     const hours = Math.floor(seconds / 3600);
     seconds %= 3600;
     const minutes = Math.floor(seconds / 60);
     return { days, hours, minutes };
};

// Dynamic CPU & Load Average state
let lastCpuSnapshot = { idle: 0, total: 0 };
let simulatedLoad1m = 0.25;
let simulatedLoad5m = 0.3;
let simulatedLoad15m = 0.35;

const calculateCpuAndLoad = () => {
     const cpus = os.cpus();
     let idle = 0;
     let total = 0;
     for (const cpu of cpus) {
          for (const type in cpu.times) {
               total += (cpu.times as any)[type];
          }
          idle += cpu.times.idle;
     }

     let cpuUsage = 0;
     if (lastCpuSnapshot.total > 0) {
          const deltaTotal = total - lastCpuSnapshot.total;
          const deltaIdle = idle - lastCpuSnapshot.idle;
          if (deltaTotal > 0) {
               cpuUsage = +(100 - (deltaIdle / deltaTotal) * 100).toFixed(2);
          }
     } else {
          cpuUsage = cpus.length > 0 && total > 0 ? +(100 - (idle / total) * 100).toFixed(2) : 0;
     }
     lastCpuSnapshot = { idle, total };
     cpuUsage = Math.max(0, Math.min(100, cpuUsage));

     // Check if OS provides real load averages (Linux/macOS)
     const rawLoad = os.loadavg();
     if (rawLoad && rawLoad[0] > 0) {
          return {
               cpuUsage,
               loadAverage: {
                    '1min': +rawLoad[0].toFixed(2),
                    '5min': +rawLoad[1].toFixed(2),
                    '15min': +rawLoad[2].toFixed(2),
               },
          };
     }

     // Windows Fallback: Simulate realistic 1m, 5m, 15m moving curves
     const currentLoadFactor = (cpuUsage / 100) * Math.min(cpus.length, 4);
     simulatedLoad1m = +(simulatedLoad1m * 0.6 + currentLoadFactor * 0.4).toFixed(2);
     simulatedLoad5m = +(simulatedLoad5m * 0.85 + currentLoadFactor * 0.15).toFixed(2);
     simulatedLoad15m = +(simulatedLoad15m * 0.95 + currentLoadFactor * 0.05).toFixed(2);

     return {
          cpuUsage,
          loadAverage: {
               '1min': simulatedLoad1m,
               '5min': simulatedLoad5m,
               '15min': simulatedLoad15m,
          },
     };
};

const serverHealth = async () => {
     const totalMemory = os.totalmem();
     const freeMemory = os.freemem();
     const usedMemory = totalMemory - freeMemory;
     const usedMemoryPercentage = +((usedMemory / totalMemory) * 100).toFixed(2);

     const { cpuUsage, loadAverage } = calculateCpuAndLoad();

     const isDbConnected = mongoose.connection.readyState === 1;
     const isRedisConnected = redisConnection?.status === 'ready';
     const isHealthy = usedMemoryPercentage < 85 && isDbConnected;
     const status = !isHealthy ? 'critical' : usedMemoryPercentage < 60 ? 'healthy' : 'moderate';

     const procMem = process.memoryUsage();

     return {
          status,
          database: {
               status: isDbConnected ? 'connected' : 'disconnected',
               readyState: mongoose.connection.readyState,
          },
          redis: {
               status: isRedisConnected ? 'connected' : 'disconnected',
          },
          queues: [],
          cpuCores: os.cpus().length,
          cpuUsage,
          cpuUsagePercentage: cpuUsage,
          loadAverage,
          memory: {
               totalMemory: formatBytes(totalMemory),
               freeMemory: formatBytes(freeMemory),
               usedMemory: formatBytes(usedMemory),
               usedMemoryPercentage,
               process: {
                    rss: formatBytes(procMem.rss),
                    heapTotal: formatBytes(procMem.heapTotal),
                    heapUsed: formatBytes(procMem.heapUsed),
               },
          },
          uptime: formatUptime(os.uptime()),
          timestamp: new Date().toISOString(),
     };
};

export const ServerHealthServices = {
     serverHealth,
};
