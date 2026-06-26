#!/bin/bash
# =============================================================================
# Field AI — Model Download Script (Llama.cpp / GGUF)
# =============================================================================
# Downloads the 4-bit quantized Phi-3.5-mini model in GGUF format for use with
# llama.rn on iOS and Android.
#
# Usage: ./scripts/download_model.sh
# =============================================================================

set -e
CYAN='\033[0;36m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'

info() { echo -e "${CYAN}[INFO]${NC} $1"; }
success() { echo -e "${GREEN}[OK]${NC} $1"; }

MODEL_URL="https://huggingface.co/bartowski/Phi-3.5-mini-instruct-GGUF/resolve/main/Phi-3.5-mini-instruct-Q4_K_M.gguf"
MODEL_DIR="./mobile/assets/models"
MODEL_FILE="${MODEL_DIR}/phi-3.5-mini-instruct-q4.gguf"

echo ""
echo "  ⚡ Field AI — Native Model Download (GGUF)"
echo "  ═════════════════════════════════════════"
echo "  Format: Llama.cpp GGUF (4-bit Quantized)"
echo "  Engine: llama.rn (C++ Native)"
echo ""

mkdir -p "${MODEL_DIR}"

if [ -f "${MODEL_FILE}" ]; then
  success "Model already exists at ${MODEL_FILE}. Skipping download."
else
  info "Downloading 4-bit Phi-3.5-mini model (~2.4 GB)..."
  curl -L -o "${MODEL_FILE}" "${MODEL_URL}"
  success "Download complete!"
fi

ls -lh "${MODEL_FILE}"
echo ""
echo -e "${GREEN}✅ Ready for native inference!${NC}"
echo ""
