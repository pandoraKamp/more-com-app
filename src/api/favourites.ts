import axios from 'axios';

export const previewApi = axios.create({
  baseURL: 'https://www.more.com',
  withCredentials: true,
});

