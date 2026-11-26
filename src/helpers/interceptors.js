import { getLocalStorage } from "./frontendHelper";

export function attachInterceptors(client, dispatch) {
  client.interceptors.request.use((config) => {
    const token = getLocalStorage("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error?.response?.status === 401) {
        dispatch({ type: "authentication/logout" });
      }
      return Promise.reject(error);
    },
  );
}
