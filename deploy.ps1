$NAS_IP = "192.168.31.106"
$NAS_PORT = "22"
$NAS_USER = "15136399448"
$NAS_PASSWORD = "Qaq15136399448..." # 注意：Windows SSH 目前不支持通过脚本直接注入密码，此变量仅供手动输入时参考。
$NAS_PROJECT_DIR = "/volume1/docker/food-order-app"

$IMAGE_NAME = "food-order-app:v1-arm64"
$TAR_NAME = "food-order-app-v1-arm64.tar"

Write-Host "--- NAS DEPLOY START ---"

# 1. Build
Write-Host "1. Building ARM64 image..."
docker buildx build --platform linux/arm64 -t $IMAGE_NAME --load .
if ($LASTEXITCODE -ne 0) { throw "Build failed" }

# 2. Save
Write-Host "2. Exporting image..."
if (Test-Path $TAR_NAME) { Remove-Item $TAR_NAME }
docker save -o $TAR_NAME $IMAGE_NAME
if ($LASTEXITCODE -ne 0) { throw "Save failed" }

# 3. Create Remote Dir (防止目录不存在报错)
$mkdirCmd = "mkdir -p " + $NAS_PROJECT_DIR
ssh -o StrictHostKeyChecking=no -p $NAS_PORT ($NAS_USER + "@" + $NAS_IP) $mkdirCmd

# 4. Transfer
Write-Host "4. Transferring files..."
$scpTarget = $NAS_USER + "@" + $NAS_IP + ":" + $NAS_PROJECT_DIR + "/"
scp -o StrictHostKeyChecking=no -P $NAS_PORT docker-compose.yml $scpTarget
scp -o StrictHostKeyChecking=no -P $NAS_PORT $TAR_NAME $scpTarget
if ($LASTEXITCODE -ne 0) { throw "Transfer failed" }

# 5. Remote commands
$remoteCmd = "cd " + $NAS_PROJECT_DIR + " && docker-compose down && (docker rmi " + $IMAGE_NAME + " || true) && docker load -i " + $TAR_NAME + " && docker-compose up -d"
ssh -o StrictHostKeyChecking=no -p $NAS_PORT ($NAS_USER + "@" + $NAS_IP) $remoteCmd

Write-Host "--- DEPLOY SUCCESS ---"
