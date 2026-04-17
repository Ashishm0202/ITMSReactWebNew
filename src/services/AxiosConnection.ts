import axios, { AxiosRequestConfig } from 'axios'

const API_BASE = import.meta.env.VITE_API_URL || 'https://aonapps.in:7089/api'

const axiosCon = {
  get: async (endpoint: string) => {
    const response = await axios.get(`${API_BASE}${endpoint}`)
    return response.data
  },

  post: async (endpoint: string, data: any) => {
    const response = await axios.post(`${API_BASE}${endpoint}`, data)
    return response.data
  },

  getJSON: async (endpoint: string) => {
    const response = await axios.get(`${API_BASE}${endpoint}`, {
      headers: { 'Content-Type': 'application/json' },
    })
    return response.data
  },

  getWithHeaders: async (
    endpoint: string,
    headers: Record<string, string> = {}
  ) => {
    try {
      const config: AxiosRequestConfig = {
        method: 'get',
        url: `${API_BASE}${endpoint}`,
        headers,
        maxBodyLength: Infinity,
      }
      const response = await axios.request(config)
      return response.data
    } catch (error) {
      console.error(`Error in request to ${endpoint}:`, error)
      throw error
    }
  },

  postWithHeaders: async (
    endpoint: string,
    data: any,
    headers: Record<string, string> = {}
  ) => {
    try {
      const config: AxiosRequestConfig = {
        method: 'post',
        url: `${API_BASE}${endpoint}`,
        data,
        headers,
        maxBodyLength: Infinity,
      }
      const response = await axios.request(config)

      console.log(data);
      
      console.log(response.status);
      
      return response.data
    } catch (error) {
      console.error(`Error in request to ${endpoint}:`, error)
      throw error
    }
  },
}

export default axiosCon
