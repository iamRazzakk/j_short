
const getBaseUrl = () => {
    return process.env.NEXT_PUBLIC_BASE_URL;
}
export const baseUrlApi = getBaseUrl() + "/api/v1";
export const socketUrl = getBaseUrl();
export const imageUrl = getBaseUrl();