#!/bin/bash
# Bash 脚本 - 生成本地 HTTPS 证书
# 使用方法: ./generate-cert.sh

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}====================================${NC}"
echo -e "${CYAN}  生成本地 HTTPS 证书${NC}"
echo -e "${CYAN}====================================${NC}"
echo ""

# 检查 mkcert 是否安装
if ! command -v mkcert &> /dev/null; then
    echo -e "${RED}❌ 错误: 未找到 mkcert 命令${NC}"
    echo ""
    echo -e "${YELLOW}请先安装 mkcert:${NC}"
    echo -e "${NC}  macOS:  brew install mkcert${NC}"
    echo -e "${NC}  Linux:  参见 HTTPS_SETUP.md${NC}"
    echo ""
    exit 1
fi

echo -e "${GREEN}✅ 找到 mkcert: $(which mkcert)${NC}"
echo ""

# 检查是否已安装本地 CA
echo -e "${CYAN}📋 检查本地 CA...${NC}"
if ! mkcert -check-ca &> /dev/null; then
    echo -e "${YELLOW}⚠️  本地 CA 未安装，正在安装...${NC}"
    mkcert -install
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ 本地 CA 安装成功${NC}"
    else
        echo -e "${RED}❌ 本地 CA 安装失败${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✅ 本地 CA 已安装${NC}"
fi

echo ""

# 创建证书目录
CERT_DIR=".cert"
if [ ! -d "$CERT_DIR" ]; then
    echo -e "${CYAN}📁 创建证书目录: $CERT_DIR${NC}"
    mkdir -p "$CERT_DIR"
fi

echo ""

# 生成证书
echo -e "${CYAN}🔐 生成 HTTPS 证书...${NC}"
echo -e "${NC}  域名: localhost, 127.0.0.1, ::1${NC}"

mkcert -key-file "$CERT_DIR/localhost-key.pem" -cert-file "$CERT_DIR/localhost-cert.pem" localhost 127.0.0.1 ::1

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✅ 证书生成成功！${NC}"
    echo ""
    echo -e "${CYAN}📄 证书文件位置:${NC}"
    echo -e "${NC}  证书: $CERT_DIR/localhost-cert.pem${NC}"
    echo -e "${NC}  私钥: $CERT_DIR/localhost-key.pem${NC}"
    echo ""
    echo -e "${CYAN}🚀 现在可以启动 HTTPS 开发服务器了:${NC}"
    echo -e "${NC}  npm run dev${NC}"
    echo ""
    echo -e "${CYAN}🌐 访问地址:${NC}"
    echo -e "${NC}  https://localhost:5173${NC}"
    echo ""
else
    echo ""
    echo -e "${RED}❌ 证书生成失败${NC}"
    exit 1
fi

echo -e "${CYAN}====================================${NC}"
echo -e "${GREEN}  完成！${NC}"
echo -e "${CYAN}====================================${NC}"
