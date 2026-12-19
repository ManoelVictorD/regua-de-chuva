#!/usr/bin/env python3
"""Frescor dos dados datados (preços de materiais e contexto do alerta INMET): o README carrega `dados-atualizados-em: AAAA-MM-DD` e
`dados-validade-dias: N`; este vigia falha quando a validade vence,
para preço velho nunca ser exibido como atual em silêncio (A87).
"""
import re
import sys
from datetime import date
from pathlib import Path

README = Path(__file__).resolve().parent.parent / "README.md"


def main() -> int:
    texto = README.read_text(encoding="utf-8")
    m_data = re.search(r"dados-atualizados-em:\s*(\d{4}-\d{2}-\d{2})", texto)
    m_val = re.search(r"dados-validade-dias:\s*(\d+)", texto)
    if not m_data or not m_val:
        print("FALHA frescor: marca de frescor ausente no README (A87)")
        return 1
    atualizado = date.fromisoformat(m_data.group(1))
    validade = int(m_val.group(1))
    idade = (date.today() - atualizado).days
    print(f"dados de {atualizado} | idade {idade} dias | validade {validade} dias")
    if idade > validade:
        print("FALHA frescor: preços/contexto vencidos - reconferir fontes e atualizar a marca")
        return 1
    print("OK frescor: dados dentro da validade")
    return 0


if __name__ == "__main__":
    sys.exit(main())
