import axios from "axios";
import { attachInterceptors } from "./interceptors";

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5080/api";
// const baseURL =  "https://uatrposapi.posapt.au/api";


export const API = axios.create({ baseURL });

let interceptorsAttached = false;

export function initApiInterceptors(dispatch) {
  if (interceptorsAttached) {
    return;
  }
  attachInterceptors(API, dispatch);
  interceptorsAttached = true;
}
