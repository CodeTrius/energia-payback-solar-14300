# energia-payback-solar-14300

Calculadora interativa de retorno financeiro para geração solar fotovoltaica sob a **Lei 14.300 (SCEE)**, comparando o regime **GD II** (escalonamento anual do Fio B) com o regime **GD I** ao longo de 25 anos.

[Abrir a calculadora interativa](https://codetrius.github.io/energia-payback-solar-14300/)

## Recursos

- **Escalonamento oficial do Fio B:** 15% (2023), 30% (2024), 45% (2025), 60% (2026), 75% (2027), 90% (2028). Para 2029+, o modelo usa 100% como **premissa de simulação**, não como percentual legal confirmado. A [Lei 14.300/2022, arts. 17 e 27](https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14300.htm), prevê a regra do art. 17 após a transição; há situações específicas e prazos distintos não modelados aqui.
- **Indicadores financeiros:** Payback simples, Payback descontado, VPL, TIR, LCOE e impacto acumulado da Lei 14.300.
- **Presets regionais:** Nordeste, Sudeste e Sul, além de exportação do fluxo de caixa em CSV.

A TIR é buscada no intervalo de −50% a 200%; quando não é encontrada uma raiz com o critério de mudança de sinal, retorna indisponível. Fluxos não convencionais podem ter múltiplas raízes. O resultado é uma estimativa de cenário, não uma validação tarifária integral.

## Testes

~~~sh
node --test test_calculo.mjs
~~~
