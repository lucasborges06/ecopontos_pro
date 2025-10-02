// calculadora.js - estimativa rápida de emissões
document.addEventListener('DOMContentLoaded', ()=>{
  const form = document.getElementById('calc-form');
  const out = document.getElementById('emission-value');
  const advice = document.getElementById('emission-advice');
  if(!form) return;
  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const fd = new FormData(form);
    const km = Number(fd.get('km')||0); // km per week by car
    const kwh = Number(fd.get('kwh')||0); // kWh per month
    const flights = Number(fd.get('flights')||0); // flights per year

    // rough emission factors: car 0.21 kgCO2/km, electricity 0.000233 tCO2/kWh -> convert to kg
    const carKgPerWeek = km * 0.21;
    const carKgPerYear = carKgPerWeek * 52;
    const elecKgPerYear = kwh * 12 * 0.233;
    const flightKgPerYear = flights * 150; // short flight estimate
    const totalKg = Math.round(carKgPerYear + elecKgPerYear + flightKgPerYear);

    out.textContent = totalKg + ' kg CO₂ / ano (estimado)';
    let msg = '';
    if(totalKg < 2000) msg = 'Boa! Suas emissões são relativamente baixas. Continue as práticas sustentáveis.';
    else if(totalKg < 5000) msg = 'Moderado — considere reduzir viagens de carro e otimizar o consumo de energia.';
    else msg = 'Alto — pense em substituição por transporte coletivo/viagens menores e maior eficiência energética.';
    advice.textContent = msg;
  });
});
