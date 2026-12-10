export type IVerifyEmail = {
     email: string;
     oneTimeCode: number;
};

export type ILoginData = {
     email: string;
     password: string;
     timezone: string;
     fcmToken?: string;
     deviceId?: string;
     deviceType?: 'android' | 'ios' | 'web';
     clientIp?: string;
     clientUserAgent?: string;
     fbc?: string;
     fbp?: string;
     fbclid?: string;
};

export type IAuthResetPassword = {
     newPassword: string;
     confirmPassword: string;
};

export type IChangePassword = {
     currentPassword: string;
     newPassword: string;
     confirmPassword: string;
};
