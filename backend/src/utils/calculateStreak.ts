import moment from 'moment-timezone';

export const calculateLoginStreak = (lastLogin: Date | null, loginCount: number, timezone: string = 'UTC') => {
     const safeTimezone = timezone && moment.tz.zone(timezone) ? timezone : 'UTC';
     const today = moment().tz(safeTimezone).startOf('day');

     const last = lastLogin ? moment(lastLogin).tz(safeTimezone).startOf('day') : null;

     let streak = loginCount || 0;

     if (!last) {
          streak = 1;
     } else {
          const diffDays = today.diff(last, 'days');

          if (diffDays === 0) {
               streak = Math.max(streak, 1);
          } else if (diffDays === 1) {
               streak += 1;
          } else if (diffDays > 1) {
               streak = 1;
          }
     }

     return streak;
};
