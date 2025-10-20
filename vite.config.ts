import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: {
            '@': resolve(__dirname, './src')
        }
    },
    build: {
        outDir: 'dist-dev',
        rollupOptions: {
            input: {
                sidepanel: resolve(__dirname, 'src/sidepanel/index.html')
            }
        }
    },
    server: {
        strictPort: true,
        port: 5173,
        hmr: {
            clientPort: 5173
        }
    },
    test: {
        globals: true,
        environment: 'jsdom'
    }
});