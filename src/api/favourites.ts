import axios from 'axios';

export const previewApi = axios.create({
  baseURL: 'https://preview.more.com',
  withCredentials: true,
});

