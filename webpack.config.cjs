const path = require('path')
const HtmlWebpackPlugin = require('html-webpack-plugin')
const MiniCssExtractPlugin = require('mini-css-extract-plugin')

const isProduction = process.env.NODE_ENV === 'production'

module.exports = {
  // 1️⃣ 模式：production 自动压缩代码 + tree-shaking
  mode: isProduction ? 'production' : 'development',

  // 2️⃣ 入口
  entry: {
    index: './src/js/index.js',
    manage: './src/js/manage.js',
    login: './src/js/login.js',
    profile: './src/js/profile.js'
  },

  // 3️⃣ 出口
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'js/[name].[contenthash:8].js',  // contenthash：文件内容变了才生成新文件名
    clean: true
  },

  // 4️⃣ Loader
  module: {
    rules: [
      {
        test: /\.css$/,
        use: [
          isProduction ? MiniCssExtractPlugin.loader : 'style-loader',
          'css-loader'
        ]
      },
      {
        test: /\.less$/,
        use: [
          isProduction ? MiniCssExtractPlugin.loader : 'style-loader',
          'css-loader',
          'less-loader'
        ]
      },
      {
        test: /\.(png|jpg|gif|svg)$/,
        type: 'asset',
        parser: {
          dataUrlCondition: {
            maxSize: 8 * 1024
          }
        }
      }
    ]
  },

  // 5️⃣ 插件
  plugins: [
    // 生产环境：CSS 提取成独立文件（<link> 加载）
    // 开发环境：style-loader（<style> 注入）
    ...(isProduction ? [new MiniCssExtractPlugin({
      filename: 'css/[name].[contenthash:8].css'
    })] : []),

    new HtmlWebpackPlugin({
      template: './src/pages/index.html',
      filename: 'index.html',
      chunks: ['index']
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

  // 6️⃣ 解析别名
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },

  // 7️⃣ source-map：生产用轻量级，开发用详细版
  devtool: isProduction ? 'source-map' : 'eval-source-map',

  // 8️⃣ 生产优化：提取公共依赖
  optimization: {
    splitChunks: {
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,  // 匹配 node_modules 里的包
          name: 'vendor',                   // 提取到 vendor.js
          chunks: 'all'                     // 所有入口都生效
        }
      }
    }
  },

  // 9️⃣ 开发服务器
  devServer: {
    port: 3001,
    open: true,
    hot: true,
    watchFiles: ['src/pages/**/*.html'],
    proxy: [
      {
        context: ['/api', '/uploads'],
        target: 'http://localhost:3000'
      }
    ]
  }
}
