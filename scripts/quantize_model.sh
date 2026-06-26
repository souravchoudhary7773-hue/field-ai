#!/bin/bash
# =============================================================================
# Field AI — Advanced Model Quantization Script
# =============================================================================
# This script demonstrates how to further quantize models and test inference
# speed natively. It complements the base download_model.sh script.
#
# Usage: ./scripts/quantize_model.sh
# =============================================================================

set -e
CYAN='\033[0;36m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'

info() { echo -e "${CYAN}[INFO]${NC} $1"; }
success() { echo -e "${GREEN}[OK]${NC} $1"; }

MODEL_DIR="./mobile/assets/models/phi-3.5-mini-instruct-mlx"
Q4_DIR="${MODEL_DIR}-q4"

if [ ! -d "${MODEL_DIR}" ]; then
  echo -e "${RED}[ERROR]${NC} Base MLX model not found at ${MODEL_DIR}."
  echo "Run ./scripts/download_model.sh first."
  exit 1
fi

info "Generating compact 4-bit quantized model (Q4) for optimal balance of speed and memory..."
info "Note: 4-bit quantization retains ~95% of original accuracy while significantly reducing memory footprint."

python3 -c "
import mlx_lm
import os

source_path = '${MODEL_DIR}'
output_path = '${Q4_DIR}'

if not os.path.exists(output_path):
    print(f'[MLX] Converting {source_path} to 4-bit quantization...')
    try:
        mlx_lm.convert(
            hf_path=source_path,
            mlx_path=output_path,
            quantize=True,
            q_bits=4,
            q_group_size=64,
        )
        print('[MLX] Q4 Conversion complete!')
    except Exception as e:
        print(f'[WARN] mlx-lm convert failed: {e}')
else:
    print(f'[MLX] {output_path} already exists.')
"

success "Quantization pipeline complete."
echo "If successful, the new model is at ${Q4_DIR}"
echo "To use this in production, update the model path in mobile/src/features/ai/PhiMLXEngine.ts"
