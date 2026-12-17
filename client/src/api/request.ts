import axios from 'axios';

const request = axios.create({
    baseURL: 'http://localhost:8080',
    timeout: 15000
})

export const get = function<T>(url:string, params?:any) {
    return request.get<any,T>(url, {params});
}

export const post = function<T>(url:string, body?:any, config?:any) {
    return request.post<any,T>(url, body, config);
}

export const put = function<T>(url:string, body?:any, config?:any) {
    return request.put<any,T>(url, body, config);
}

export const _delete = function<T>(url:string, data?:any) {
    return request.delete<any,T>(url, {data});
}

request.interceptors.request.use(request => {
    return request;
}, error => Promise.reject(error))

request.interceptors.response.use(response => {
    return response.data;
}, error => Promise.reject(error))

export default request;