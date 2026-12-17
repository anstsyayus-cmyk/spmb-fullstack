import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:3000",
  headers: {
    "x-csrf-token": "SPMB-SECURE-2027",
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      return Promise.reject(
        new Error(
          "Server backend tidak terhubung. Pastikan server sedang berjalan di port 3000."
        )
      );
    }
    return Promise.reject(error);
  }
);

export default api;