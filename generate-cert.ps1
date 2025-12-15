# PowerShell 脚本 - 生成本地 HTTPS 证书
# 使用方法: .\generate-cert.ps1

Write-Host "====================================" -ForegroundColor Cyan
Write-Host "  生成本地 HTTPS 证书" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

# 检查 mkcert 是否安装
$mkcertPath = Get-Command mkcert -ErrorAction SilentlyContinue

if (-not $mkcertPath) {
    Write-Host "❌ 错误: 未找到 mkcert 命令" -ForegroundColor Red
    Write-Host ""
    Write-Host "请先安装 mkcert:" -ForegroundColor Yellow
    Write-Host "  方法 1 (Chocolatey): choco install mkcert" -ForegroundColor White
    Write-Host "  方法 2 (Scoop):      scoop install mkcert" -ForegroundColor White
    Write-Host "  方法 3 (手动):       https://github.com/FiloSottile/mkcert/releases" -ForegroundColor White
    Write-Host ""
    exit 1
}

Write-Host "✅ 找到 mkcert: $($mkcertPath.Source)" -ForegroundColor Green
Write-Host ""

# 检查是否已安装本地 CA
Write-Host "📋 检查本地 CA..." -ForegroundColor Cyan
$caInstalled = mkcert -check-ca 2>&1

if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  本地 CA 未安装，正在安装..." -ForegroundColor Yellow
    mkcert -install
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ 本地 CA 安装成功" -ForegroundColor Green
    } else {
        Write-Host "❌ 本地 CA 安装失败" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "✅ 本地 CA 已安装" -ForegroundColor Green
}

Write-Host ""

# 创建证书目录
$certDir = ".cert"
if (-not (Test-Path $certDir)) {
    Write-Host "📁 创建证书目录: $certDir" -ForegroundColor Cyan
    New-Item -ItemType Directory -Path $certDir | Out-Null
}

Write-Host ""

# 生成证书
Write-Host "🔐 生成 HTTPS 证书..." -ForegroundColor Cyan
Write-Host "  域名: localhost, 127.0.0.1, ::1" -ForegroundColor White

mkcert -key-file "$certDir\localhost-key.pem" -cert-file "$certDir\localhost-cert.pem" localhost 127.0.0.1 ::1

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ 证书生成成功！" -ForegroundColor Green
    Write-Host ""
    Write-Host "📄 证书文件位置:" -ForegroundColor Cyan
    Write-Host "  证书: $certDir\localhost-cert.pem" -ForegroundColor White
    Write-Host "  私钥: $certDir\localhost-key.pem" -ForegroundColor White
    Write-Host ""
    Write-Host "🚀 现在可以启动 HTTPS 开发服务器了:" -ForegroundColor Cyan
    Write-Host "  npm run dev" -ForegroundColor White
    Write-Host ""
    Write-Host "🌐 访问地址:" -ForegroundColor Cyan
    Write-Host "  https://localhost:5173" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "❌ 证书生成失败" -ForegroundColor Red
    exit 1
}

Write-Host "====================================" -ForegroundColor Cyan
Write-Host "  完成！" -ForegroundColor Green
Write-Host "====================================" -ForegroundColor Cyan
