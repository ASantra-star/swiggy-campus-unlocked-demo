# Downloads the six food photos from the original Lovable project into public\img.
# Run from the project root in PowerShell:  powershell -ExecutionPolicy Bypass -File scripts\download-food-photos.ps1
$base = "https://id-preview--7d21b868-b5e1-4d7b-9687-d270b489b2d4.lovable.app/__l5e/assets-v1"
New-Item -ItemType Directory -Force -Path "public\img" | Out-Null
$files = @(
  @{ path = "9c6c4f8d-1bcb-48eb-a422-03533865d1db/snacks.jpg"; name = "snacks.jpg" },
  @{ path = "92f357ed-aac5-4737-a2b5-f509b20a1d03/biryani.jpg"; name = "biryani.jpg" },
  @{ path = "5d585736-f3c2-4144-9262-f981b201909e/pizza.jpg"; name = "pizza.jpg" },
  @{ path = "b097f620-b7a3-4ee5-8fe3-adfc90db0a61/chinese.jpg"; name = "chinese.jpg" },
  @{ path = "41aeb32c-aea4-4a49-b318-1fbc1698990d/dessert.jpg"; name = "dessert.jpg" },
  @{ path = "1f760f83-9525-4638-9102-699829b9800b/bowl.jpg"; name = "bowl.jpg" }
)
foreach ($f in $files) {
  try {
    Invoke-WebRequest -Uri "$base/$($f.path)" -OutFile "public\img\$($f.name)" -ErrorAction Stop
    Write-Host "Downloaded $($f.name)"
  } catch {
    Write-Host "Could not download $($f.name): $($_.Exception.Message)"
  }
}
Write-Host "Done. Commit public\img\*.jpg and redeploy."
