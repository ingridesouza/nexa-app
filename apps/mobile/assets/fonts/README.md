# Fontes do app

Inter Tight e Caveat (licença OFL, arquivos `LICENSE_*`), reduzidas aos caracteres
usados em português para carregar rápido. Outros caracteres (emojis, outros
alfabetos) usam a fonte do aparelho.

Para gerar de novo, a partir do TTF completo do Google Fonts:

    python -m fontTools.subset Original.ttf --output-file=Saida.ttf \
      --unicodes="U+0020-007E,U+00A0-017F,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+25CF" \
      --layout-features='*'
