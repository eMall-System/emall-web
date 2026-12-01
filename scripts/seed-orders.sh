#!/bin/sh
# Seeds customer orders for one branch shop through the real API (local development only).
# For each test customer it: registers (if new), logs in, saves a dummy card, adds products
# to the cart and places an order. Every 3rd order is a Delivery order, the rest Collection.
#
# Usage (Git Bash / macOS / Linux, needs curl + python):
#   SHOP=2 PROD=1 sh scripts/seed-orders.sh               # 3 orders of branch product 1
#   SHOP=2 PROD=1 VPROD=2 VARS="1 2 3" START=4 COUNT=2 sh scripts/seed-orders.sh
#
#   SHOP   branch ShopId                        (required)
#   PROD   branch Prod_ID of a product without variants   (required)
#   VPROD  branch Prod_ID of a variant product   (optional)
#   VARS   that product's variant ids, space-separated (required with VPROD)
#   START  first customer number (default 1) -> seed.customer<START>@example.com
#   COUNT  how many customers/orders (default 3)
#   API    default http://localhost:5150
#
# Product/variant ids: GET /api/Products/GetBProductsByShopID/{SHOP} (dto.prod_ID, dto.variants[].id).
# A customer can only have one active order per shop, so use a new START for more orders.

set -e
API=${API:-http://localhost:5150}
B="$API/api"
: "${SHOP:?set SHOP}" "${PROD:?set PROD}"
START=${START:-1}
COUNT=${COUNT:-3}
PASS="willow-stone-harbour-9"   # local test accounts only
json() { python -c "import sys,json; d=json.load(sys.stdin); print($1)"; }

i=$START
while [ "$i" -lt $((START + COUNT)) ]; do
  EMAIL="seed.customer$i@example.com"
  curl -s -X POST "$B/Authentication/UserRegister" -H "Content-Type: application/json" \
    -d "{\"fullnames\":\"Seed Customer $i\",\"phone\":\"07155$(printf %05d $i)\",\"email\":\"$EMAIL\",\"password\":\"$PASS\",\"type\":\"Customer\"}" >/dev/null
  LOGIN=$(curl -s -X POST "$B/Authentication/UserLogin" -H "Content-Type: application/json" -d "{\"emailorphone\":\"$EMAIL\",\"password\":\"$PASS\"}")
  TOK=$(echo "$LOGIN" | json "d.get('token') or ''")
  [ -n "$TOK" ] || { echo "login failed for $EMAIL: $LOGIN"; exit 1; }
  CUS=$(echo "$LOGIN" | json "d['userID']")
  H="Authorization: Bearer $TOK"

  CARD=$(curl -s -X POST "$B/Cashout/SaveBankCard" -H "$H" -H "Content-Type: application/json" \
    -d "{\"Card_Name\":\"Test Visa\",\"CardHolder_Names\":\"Seed Customer $i\",\"Card_Number\":\"4111111111111111\",\"Card_Acc_Number\":\"000000000$i\",\"Card_ExpDate\":\"12/30\",\"Card_CVV\":123,\"CusID\":$CUS}" | json "d['statusCode']")

  curl -s -X POST "$B/Cart/AddProToCart/2/$PROD/$SHOP/$CUS" -H "$H" >/dev/null
  if [ -n "$VPROD" ]; then
    set -- $VARS
    n=$#; pick=$(( (i % n) + 1 )); eval "VAR=\${$pick}"
    curl -s -X POST "$B/Cart/AddProToCart/1/$VPROD/$SHOP/$CUS?varID=$VAR" -H "$H" >/dev/null
  fi

  TYPE=Collection; [ $((i % 3)) -eq 0 ] && TYPE=Delivery
  ORDER=$(curl -s -X POST "$B/Cashout/SaveOrder" -H "$H" -H "Content-Type: application/json" \
    -d "{\"Order_Type\":\"$TYPE\",\"Order_Date\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",\"Order_Price\":0,\"ShopId\":$SHOP,\"CardID\":$CARD,\"CusID\":$CUS}")
  echo "customer $CUS ($EMAIL) $TYPE -> $ORDER"
  i=$((i + 1))
done
