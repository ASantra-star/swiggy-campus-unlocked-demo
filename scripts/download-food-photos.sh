#!/usr/bin/env sh
# Downloads the six food photos from the original Lovable project into public/img.
# Run from the project root:  sh scripts/download-food-photos.sh
# Needs the Lovable preview to be reachable in your browser/network.
BASE="https://id-preview--7d21b868-b5e1-4d7b-9687-d270b489b2d4.lovable.app/__l5e/assets-v1"
mkdir -p public/img
curl -fL "$BASE/9c6c4f8d-1bcb-48eb-a422-03533865d1db/snacks.jpg"  -o public/img/snacks.jpg
curl -fL "$BASE/92f357ed-aac5-4737-a2b5-f509b20a1d03/biryani.jpg" -o public/img/biryani.jpg
curl -fL "$BASE/5d585736-f3c2-4144-9262-f981b201909e/pizza.jpg"   -o public/img/pizza.jpg
curl -fL "$BASE/b097f620-b7a3-4ee5-8fe3-adfc90db0a61/chinese.jpg" -o public/img/chinese.jpg
curl -fL "$BASE/41aeb32c-aea4-4a49-b318-1fbc1698990d/dessert.jpg" -o public/img/dessert.jpg
curl -fL "$BASE/1f760f83-9525-4638-9102-699829b9800b/bowl.jpg"    -o public/img/bowl.jpg
echo "Done. Commit public/img/*.jpg and redeploy."
