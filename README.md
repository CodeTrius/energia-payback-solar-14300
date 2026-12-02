# energia-payback-solar-14300

Calculadora interativa de retorno financeiro para geração solar fotovoltaica sob a **Lei 14.300 (SCEE)**, comparando o regime **GD II** (escalonamento anual do Fio B) com o regime **GD I** ao longo de 25 anos.

[Abrir a calculadora interativa](https://codetrius.github.io/energia-payback-solar-14300/)

## Recursos

- **Escalonamento oficial do Fio B:** 15% (2023), 30% (2024), 45% (2025), 60% (2026), 75% (2027), 90% (2028) e 100% (2029+).
- **Indicadores financeiros:** Payback simples, Payback descontado, VPL, TIR, LCOE e impacto acumulado da Lei 14.300.
- **Presets regionais:** Nordeste, Sudeste e Sul, além de exportação do fluxo de caixa em CSV.

## Testes

~~~sh
node --test test_calculo.mjs
~~~
