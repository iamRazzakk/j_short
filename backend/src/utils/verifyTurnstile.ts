// src/utils/verifyTurnstile.ts

import config from '../config';

export const verifyTurnstile = async (captchaToken: string): Promise<boolean> => {
     const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          headers: {
               'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
               secret: config.cloudflare.turnstile_secret_key as string,
               response: captchaToken,
          }),
     });

     const data = await response.json();

     return data.success === true;
};
