import { getCovidData, getWorldStatsByDay, getCountryStatsByDay } from './getCovidData';

const searchInput = document.querySelector('#list__search');
const indicator = document.querySelector('#list__indicator');
const list = document.querySelector('.list__container');
  
const createOptions = (data) => {
  const options = Object.keys(data.Global);
  options.forEach((opt) => options.push(`${opt}100000`));
  return options;
};
  
const calcValuesPer100k = (data, country) => {
  const result = {};
  Object.keys(data.Global).forEach((opt) => {
    const population = country.Premium.CountryStats.Population;
    let valuePer100k = ((country[opt] / population) * 100000);
    if (Number.isNaN(valuePer100k)) valuePer100k = 0;
    result[`${opt}100000`] = valuePer100k.toFixed(2);
  });
  return result;
};
  
const loadRows = (data, option) => {
  data.Countries.forEach((country) => {
    const row = document.createElement('div');
    const name = document.createElement('div');
    const value = document.createElement('div');
    const population = { population: country.Premium.CountryStats.Population };
  
    row.classList.add('list__row');
    name.textContent = country.Country;
    name.style.setProperty('background-image', `url(https://www.countryflags.io/${country.CountryCode}/shiny/24.png)`); 
    value.textContent = country[option];
  
    Object.assign(row.dataset, country, calcValuesPer100k(data, country), population);
    ['Slug', 'Premium', 'Date'].forEach((prop) => delete row.dataset[prop]);
  
    row.append(name, value);
    list.append(row);
  });
};
  
const sortRows = (option) => {
  const activeElement = document.querySelector('.list__row_active');
  const rows = document.querySelectorAll('.list__row');
  const rowsSorted = Array.from(rows).sort((a, b) => {
    const firtNum = parseFloat(a.dataset[option], 10);
    const secondNum = parseFloat(b.dataset[option], 10);
    if (firtNum > secondNum) return -1;
    if (firtNum < secondNum) return 1;
    return 0;
  });
  rows.forEach((row) => {
    row.style.setProperty('order', rowsSorted.indexOf(row));
    const value = row.children[1];
    value.textContent = row.dataset[option];
  });
  if (activeElement) {
    activeElement.scrollIntoView({ 
      behavior: 'smooth', 
      block: 'center' 
    });
  }
};
  
const splitWords = (string) => {
  let result = string;
  const words = ['Confirmed', 'Deaths', 'Recovered', '100 000'];
  words.forEach((word) => {
    const index = result.indexOf(word);
    if (index < 0) return;
    result = `${result.slice(0, index)} ${result.slice(index, result.length)}`;
  });
  return result;
};
  
const createSelector = (options) => {
  options.forEach((option) => {
    const selectorOption = document.createElement('option');
    selectorOption.value = option;
    selectorOption.textContent = splitWords(option);
  
    indicator.appendChild(selectorOption);
    if (option === 'TotalConfirmed') {
      selectorOption.setAttribute('selected', true);
    }
  });
  return options;
};
  
const listSearchHandler = () => {
  const input = document.querySelector('#list__search');
  const filter = input.value.toUpperCase();
  const rows = Array.from(document.getElementsByClassName('list__row'));
  rows.forEach((element) => {
    const row = element;
    const countryName = row.children[0].textContent;
    if (countryName.toUpperCase().indexOf(filter) >= 0) { 
      row.style.display = '';
    } else {
      row.style.display = 'none';
    }
  });
};
  
const listClickHandler = (event) => {
  const target = event.target.parentElement;
  const activeElement = document.querySelector('.list__row_active');
  if (!target.classList.contains('list__row')) 
  return;
  if (activeElement) activeElement.classList.remove('list__row_active');
  target.classList.add('list__row_active');
  if (activeElement === target) {
    target.classList.remove('list__row_active');
    setTimeout(() => document.querySelector('.row-title-area').dispatchEvent(new Event('click')), 50);
  }
  searchInput.value = '';
  listSearchHandler();
  target.scrollIntoView({ 
    behavior: 'smooth', 
    block: 'center' 
  });
};
  
getCovidData()
  .then((data) => {
    createSelector(createOptions(data));
    loadRows(data, 'TotalConfirmed');
    sortRows('TotalConfirmed');
    list.addEventListener('click', (event) => listClickHandler(event));
    searchInput.addEventListener('input', () => listSearchHandler());
    keyboardButton.addEventListener('click', () => keyboard.toggleKeyboard());
    indicator.addEventListener('change', () => sortRows(indicator.value));
  })
  .catch((e) => new Error(e));
    
  document.querySelector('.map-wrapper > .btn').addEventListener('click', () => setTimeout(() => map.invalidateSize(true), 250));
    
  const [divDeaths, divRecovered, divCases, buttonCount, buttonAbs, buttonArea] = 
  [document.querySelector('.table-deaths'), document.querySelector('.table-recovered'), 
  document.querySelector('.table-cases'), document.querySelector('.row-title-count'), 
  document.querySelector('.row-title-abs'), document.querySelector('.row-title-area')];
    
  getCovidData()
    .then((res) => {
      const worldPopulation = 7827000000;
      document.querySelector('.update').innerText = `${res.Date.slice(11, 16)} ${res.Date.slice(0, 10)}`;
      let population = worldPopulation;
      let source = res.Global;
      const stat = { 
        world: true, 
        total: true, 
        absolute: true 
      };
        
      let [con, deat, rec] = [source.TotalConfirmed, source.TotalDeaths, source.TotalRecovered];
        
      function round(n) {
        return Math.round(n * 100) / 100;
      }
  
      function setStat() {
        if (!source) {
          [divCases, divDeaths, divRecovered].map(item => item.innerText = 'no data');
          return;
        }
        let k = 1;
        if (!stat.absolute) {
          k = population / 100000;
        }
        con = stat.total ? source.TotalConfirmed : source.NewConfirmed;
        deat = stat.total ? source.TotalDeaths : source.NewDeaths;
        rec = stat.total ? source.TotalRecovered : source.NewRecovered;
        divCases.innerText = round(con / k);
        divDeaths.innerText = round(deat / k);
        divRecovered.innerText = round(rec / k);
      }

      function toggleTotal() {
        stat.total = !stat.total;
        buttonCount.innerText = stat.total ? 'За весь период' : 'За последние сутки';
        buttonCount.classList.toggle('total');
        buttonCount.classList.toggle('new');
        setStat();
      }

      function toggleAbs() {
        stat.absolute = !stat.absolute;
        buttonAbs.innerText = stat.absolute ? 'Абсолютная величина' : 'На 100 000';
        buttonAbs.classList.toggle('absolute');
        buttonAbs.classList.toggle('relative');
        setStat();
      }

      buttonCount.addEventListener('click', () => toggleTotal());
      buttonAbs.addEventListener('click', () => toggleAbs());
    
      buttonArea.addEventListener('click', async () => {
        buttonArea.innerText = 'Данные по миру';
        population = worldPopulation;
        source = res.Global;
        setStat();
    
        const activeListRow = document.querySelector('.list__row_active');
        const click = new Event('click', { bubbles: true });

        if (activeListRow) {
          activeListRow.firstChild.dispatchEvent(click);
        }
      });
  
      list.addEventListener('click', (e) => {
        if (e.target.value) {
          if (stat.absolute === (e.target.value[e.target.value.length - 1] === 'k')) toggleAbs();
          if (stat.total === (e.target.value.slice(0, 3) !== 'Tot')) toggleTotal();
          setStat();
        }
    
        if (!e.path[1].dataset.Country) return;
        source = res.Countries.find((a) => a.CountryCode === e.path[1].dataset.CountryCode);
        buttonArea.innerText = source.Country;
        population = source.Premium.CountryStats.Population;
        setStat();
      });  
      setStat();
    });
      
    const resizeBtns = document.querySelectorAll('.btn');
      
    resizeBtns.forEach((btn) => {
      btn.addEventListener('click', (event) => {
        document.querySelector('.content-top').classList.toggle('flex');
        const target = event.target.parentElement;
        btn.classList.toggle('min');
        Array.from(document.querySelectorAll('.size'))
          .filter((div) => div !== target)
          .forEach((div) => div.classList.toggle('hidden'));
        target.classList.toggle('fit-window');
      });
    });
  
    buttonAbs.addEventListener('click', () => {
      const options = Array.from(list.querySelectorAll('option'));
      const selectedOption = options.filter((option) => option.selected)[0].value;
      options.forEach((option) => option.setAttribute('selected', false));
    
      const totalCasesOn = buttonCount.classList.contains('total');
      const absValuesOn = buttonAbs.classList.contains('absolute');
      const totalOrNew = totalCasesOn ? 'Total' : 'New';
      const absOrRel = absValuesOn ? '100000' : '';
      const casesType = selectedOption.replace(/(New)|(Total)|(100000)/g, '');
      indicator.value = `${totalOrNew}${casesType}${absOrRel}`;
    
      const targetOption = options.filter((option) => option.value === indicator.value)[0];
      targetOption.setAttribute('selected', true);
    
      indicator.dispatchEvent(new Event('change'));
    });
    
    buttonCount.addEventListener('click', () => {
      const totalCasesOn = buttonCount.classList.contains('total');
      const absValuesOn = buttonAbs.classList.contains('absolute');
      const options = Array.from(list.querySelectorAll('option'));
      const selectedOption = options.filter((option) => option.selected)[0].value;
      options.forEach((option) => option.setAttribute('selected', false));
    
      const totalOrNew = totalCasesOn ? 'New' : 'Total';
      const absOrRel = absValuesOn ? '' : '100000';
      const casesType = selectedOption.replace(/(New)|(Total)|(100000)/g, '');
      indicator.value = `${totalOrNew}${casesType}${absOrRel}`;
    
      const targetOption = options.filter((option) => option.value === indicator.value)[0];
      targetOption.setAttribute('selected', true);
    
      indicator.dispatchEvent(new Event('change'));
    });

  /* eslint-disable no-undef */
  const canvas = document.querySelector('#chart');
  
  const newCasesByDay = (totalCasesByDay) => {
    const cases = Object.values(totalCasesByDay);
    return cases.map((el, index) => {
      if (index === 0) return el;
      return el - Object.values(totalCasesByDay)[index - 1];
    });
  };
  
  const casesPer100k = (casesByDay, population) => casesByDay
    .map((el) => ((el / population) * 100000).toFixed(2));
  
  const updateChartData = (chart, data, countryCode) => {
    const { cases, recovered, deaths } = data;
    const { datasets } = chart.data;
    const { options } = chart;
    const worldPopulation = 7827000000;
    const selectedCountry = document.querySelector('.list__row_active');
    const population = countryCode ? selectedCountry.dataset.population : worldPopulation;
    const relativeValues = buttonAbs.classList.contains('relative');
  
    datasets[0].data = Object.values(cases);
    datasets[1].data = Object.values(recovered);
    datasets[2].data = Object.values(deaths);
    datasets[3].data = newCasesByDay(cases);
    datasets[4].data = newCasesByDay(recovered);
    datasets[5].data = newCasesByDay(deaths);
    if (relativeValues) {
      datasets.forEach((el) => {
        const dataset = el;
        dataset.data = casesPer100k(dataset.data, population);
      });
    }
    if (!countryCode) options.title.text = 'Statistics';
    chart.update();
  };
  
  const handleCountrySelection = (graph, countryCode) => {
    getCountryStatsByDay(countryCode)
      .then((res) => {
        const chart = graph;
        const activeRow = document.querySelector('.list__row_active');
        const countryName = activeRow.dataset.Country;
        chart.options.title.text = countryName;
        if (!res.timeline) {
          chart.data.datasets.forEach((el) => {
            const dataset = el;
            dataset.data = [];
          });
          chart.update();
        }
        if (res.timeline) updateChartData(chart, res.timeline, countryCode);
      })
      .catch((e) => new Error(e.message));
  };
  
  const addTailToLabels = (chart, tail) => chart.data.datasets
    .forEach((el) => {
      const dataset = el;
      dataset.label += tail;
    });
  
  const removeTailFromLabels = (chart, tail) => chart.data.datasets
    .forEach((el) => {
      const dataset = el;
      const tailIndex = dataset.label.indexOf(tail);
      if (tailIndex > 0) dataset.label = dataset.label.substring(0, tailIndex);
    });
  
  getWorldStatsByDay().then((DailyWorldStats) => {
    Chart.defaults.global.defaultFontFamily = 'Roboto';
    const chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: Object.keys(DailyWorldStats.cases),
        datasets: [{
          label: 'Total confirmed', pointBackgroundColor: 'orange',
        }, {
          label: 'Total recovered', pointBackgroundColor: 'green',
        }, {
          label: 'Total deaths', pointBackgroundColor: 'red',
        }, {
          label: 'New confirmed', pointBackgroundColor: 'yellow',
        }, {
          label: 'New recovered', pointBackgroundColor: 'blue',
        }, {
          label: 'New deaths', pointBackgroundColor: 'white',
        }],
      },
      options: {
        title: {
          display: true,
          fontSize: '16',
          fontColor: 'white',
        },
        legend: {
          labels: {
            boxWidth: 8,
            usePointStyle: true,
          },
          position: 'bottom',
        },
        scales: {
          xAxes: [{
            gridLines: {
              color: 'rgba(255, 255, 255, 0.1)',
            },
            ticks: {
              fontColor: 'white',
            },
          }],
          yAxes: [{
            gridLines: {
              color: 'rgba(255, 255, 255, 0.1)',
            },
            ticks: {
              fontColor: 'white',
            },
          }],
        },
      },
    });
    chart.data.datasets.forEach((el, index) => {
      const dataset = el;
      dataset.borderColor = dataset.pointBackgroundColor;
      dataset.borderWidth = 1;
      if (index > 0) dataset.hidden = true;
    });
    updateChartData(chart, DailyWorldStats);
    chart.update();
  
    list.addEventListener('click', (event) => {
      const target = event.target.parentElement;
      if (!target.classList.contains('list__row')) return;
      const countryIsSelected = !target.classList.contains('list__row_active');
      if (!countryIsSelected) updateChartData(chart, DailyWorldStats);
      if (countryIsSelected) handleCountrySelection(chart, target.dataset.CountryCode);
    });
  
    buttonAbs.addEventListener('click', () => {
      const activeRow = document.querySelector('.list__row_active');
      const tail = ' 100000';
      const absoluteOn = chart.data.datasets[0].label.indexOf(tail) === -1;
  
      if (absoluteOn) {
        addTailToLabels(chart, tail);
      } else {
        removeTailFromLabels(chart, tail);
      } 
      if (activeRow) handleCountrySelection(chart, activeRow.dataset.CountryCode);
      if (!activeRow) updateChartData(chart, DailyWorldStats);
    });
  
    indicator.addEventListener('change', () => {
      const countryIsSelected = document.querySelector('.list__row_active');
      if (!countryIsSelected) setTimeout(() => updateChartData(chart, DailyWorldStats), 0);
      if (countryIsSelected) {
        setTimeout(() => handleCountrySelection(chart, countryIsSelected.dataset.CountryCode), 0);
      }
    });
  });
