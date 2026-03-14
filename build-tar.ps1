$IMAGE_NAME = "food-order-app:v1-arm64"
$TAR_NAME = "food-order-app-v1-arm64.tar"

Write-Host "--- DOCKER BUILD & EXPORT START ---"

# 1. Build
Write-Host "1. Building ARM64 image..."
docker buildx build --platform linux/arm64 -t $IMAGE_NAME --load .
if ($LASTEXITCODE -ne 0) { 
    Write-Error "Build failed"
    exit 1 
}

# 2. Save
Write-Host "2. Exporting image to tar..."
if (Test-Path $TAR_NAME) { 
    Remove-Item $TAR_NAME -Force 
}
docker save -o $TAR_NAME $IMAGE_NAME
if ($LASTEXITCODE -ne 0) { 
    Write-Error "Save failed"
    exit 1 
}

Write-Host "--- EXPORT SUCCESS ---"
Write-Host "The tar package is ready: $TAR_NAME"
