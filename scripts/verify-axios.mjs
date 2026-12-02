import axios from 'axios';

const port = process.env.PORT ?? '3000';
const baseURL = `http://localhost:${port}`;

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

console.log('--- Default validateStatus (reject 4xx/5xx) ---');

try {
  const response = await api.get('/api/test-not-found');
  console.log('Success response:', response.data);
  console.log('Success status:', response.status);
} catch (error) {
  console.log('Caught error:', error.message);
  if (axios.isAxiosError(error)) {
    console.log('Error response status:', error.response?.status);
    console.log('Error data:', error.response?.data);
  }
}

console.log('\n--- validateStatus: status < 500 ---');
api.defaults.validateStatus = (status) => status < 500;

try {
  const response = await api.get('/api/test-not-found');
  console.log('Success response data:', response.data);
  console.log('Success status:', response.status);
} catch (error) {
  console.log('Caught error:', error.message);
  if (axios.isAxiosError(error)) {
    console.log('Error response status:', error.response?.status);
    console.log('Error data:', error.response?.data);
  }
}