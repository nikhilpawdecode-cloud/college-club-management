const isProduction = window.location.hostname !== 'localhost' && !window.location.hostname.includes('127.0.0.1');
const API_URL = isProduction ? 'https://your-backend-url.onrender.com/api' : 'http://localhost:5000/api';

async function apiRequest(endpoint, method = 'GET', data = null, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = Bearer ;

    const config = { method, headers };
    if (data) config.body = JSON.stringify(data);

    const response = await fetch(${API_URL}, config);
    return response.json();
}

const authService = {
    register: (userData) => apiRequest('/auth/register', 'POST', userData),
    login: (credentials) => apiRequest('/auth/login', 'POST', credentials),
    getMe: (token) => apiRequest('/auth/me', 'GET', null, token)
};

const clubService = {
    getClubs: () => apiRequest('/clubs'),
    getClub: (id) => apiRequest(/clubs/),
    joinClub: (id, token) => apiRequest(/clubs//join, 'POST', null, token)
};

const eventService = {
    getEvents: () => apiRequest('/events?upcoming=true'),
    registerForEvent: (id, token) => apiRequest(/events//register, 'POST', null, token)
};
