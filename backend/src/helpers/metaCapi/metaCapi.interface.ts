export interface IMetaUserData {
     email?: string;
     phone?: string;
     firstName?: string;
     lastName?: string;
     name?: string;
     clientIpAddress?: string;
     clientUserAgent?: string;
     fbc?: string;
     fbp?: string;
     country?: string;
     city?: string;
     zip?: string;
     externalId?: string;
}

export interface IMetaCustomData {
     value?: number;
     currency?: string;
     content_name?: string;
     content_category?: string;
     content_type?: string;
     content_ids?: string[];
     contents?: Array<{
          id?: string;
          quantity?: number;
          item_price?: number;
          [key: string]: any;
     }>;
     status?: string;
     num_items?: number;
     order_id?: string;
     [key: string]: any;
}

export interface IMetaEventPayload {
     eventName: 'CompleteRegistration' | 'Subscribe' | 'Purchase' | 'InitiateCheckout' | 'Lead' | 'Contact' | 'PageView' | 'ViewContent' | (string & {});
     eventTime?: number;
     eventId?: string;
     eventSourceUrl?: string;
     actionSource?: 'website' | 'app' | 'system_generated' | 'email' | 'other';
     userData: IMetaUserData;
     customData?: IMetaCustomData;
}
