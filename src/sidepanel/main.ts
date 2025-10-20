/**
 * Side Panel Vue应用入口
 */

import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import './style.css';

console.log('Vue应用正在初始化...');

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);

// 添加错误处理
app.config.errorHandler = (err, instance, info) => {
    console.error('Vue应用错误:', err, info);
};

// 挂载应用
try {
    app.mount('#app');
    console.log('Vue应用挂载成功');
} catch (error) {
    console.error('Vue应用挂载失败:', error);
}
