import axios from 'axios'
import Cookies from 'js-cookie'

const UNSPLASH_ACCESS_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY

// Backend origin from VITE_API_BASE_URL (with or without /api/v1), e.g. https://api.example.com
export const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000')
    .replace(/\/+$/, '')
    .replace(/\/api\/v1$/, '')

export const serverAPI = axios.create({
    baseURL: `${API_ORIGIN}/api/v1`,
    withCredentials: true,
    headers: {
        'ngrok-skip-browser-warning': 'true',
    }
})

serverAPI.interceptors.request.use((config) => {
    const token = Cookies.get('token')
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

export const unsplashAPI = axios.create({
    baseURL: 'https://api.unsplash.com',
    headers: {
        Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`
    }
})
