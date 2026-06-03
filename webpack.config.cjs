const path = require('path')
const HtmlWebpackPlugin = require('html-webpack-plugin')

module.exports = {
  // 1️⃣ 模式：development（开发）| production（生产）
  mode: 'development',

  // 2️⃣ 入口：从哪个文件开始打包（多页面用对象形式）
  entry: {
    index: './src/js/index.js',
    manage: './src/js/manage.js',
    login: './src/js/login.js',
    profile: './src/js/profile.js'
  },

  // 3️⃣ 出口：打包后的文件放到哪里
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'js/[name].js',  // [name] 是 entry 的 key（index/manage/login）
    clean: true  // 打包前清空 dist
  },

  // 4️⃣ Loader：处理非 JS 文件
  module: {
    rules: [
      {
        test: /\.css$/,          // 匹配 .css 文件
        use: ['style-loader', 'css-loader']
        // 执行顺序：从右到左
        // css-loader：解析 CSS 中的 import/url
        // style-loader：把 CSS 注入到 HTML 的 <style> 标签
      },
      {
        test: /\.less$/,         // 匹配 .less 文件
        use: ['style-loader', 'css-loader', 'less-loader']
        // less-loader：把 Less 编译成 CSS
      },
      {
        test: /\.(png|jpg|gif|svg)$/,  // 匹配图片文件
        type: 'asset',                  // Webpack 5 内置处理
        parser: {
          dataUrlCondition: {
            maxSize: 8 * 1024  // 小于 8KB 转 base64 内嵌
          }
        }
      }
    ]
  },

  // 5️⃣ 插件：做 Loader 做不了的事
  plugins: [
    new HtmlWebpackPlugin({
      template: './src/pages/index.html',
      filename: 'index.html',
      chunks: ['index']      // 只注入 index.js
    }),
    new HtmlWebpackPlugin({
      template: './src/pages/manage.html',
      filename: 'manage.html',
      chunks: ['manage']
    }),
    new HtmlWebpackPlugin({
      template: './src/pages/login.html',
      filename: 'login.html',
      chunks: ['login']
    }),
    new HtmlWebpackPlugin({
      template: './src/pages/profile.html',
      filename: 'profile.html',
      chunks: ['profile']
    })
  ],

  // 6️⃣ 解析别名：简化 import 路径
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')  // 用 @ 代替 src
    }
  },

  // 7️⃣ source-map：报错时指向源码位置，而非打包后的代码
  devtool: 'eval-source-map',

  // 8️⃣ 开发服务器
  devServer: {
    port: 3001,
    open: true,
    hot: true,
    watchFiles: ['src/pages/**/*.html'],
    // 代理：将 /api 请求转发到后端服务器
    proxy: [
      {
        context: ['/api', '/uploads'],
        target: 'http://localhost:3000'
      }
    ]
  }
}
