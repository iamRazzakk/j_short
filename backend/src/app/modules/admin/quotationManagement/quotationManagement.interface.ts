export interface IQuotation {
     quotation: string;
     priority: number;
     isShown: boolean;
     currentDate?: string; // Optional - will be set dynamically
}
