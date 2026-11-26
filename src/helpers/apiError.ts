import axios from "axios";

export function readApiError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) {
      return message;
    }
  }

  return "Something went wrong.";
}
