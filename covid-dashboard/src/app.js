am4core.useTheme(am4themes_animated);
let [backgroundColor, activeColor, confirmedColor, recoveredColor, deathsColor, textColor] = [
	'#1e2128',
	'#ff8726',
	'#d21a1a',
	'#45d21a',
	'#1c5fe5',
	'#ffffff',
].map(item => am4core.color(item));

const colors = { 
	active: activeColor, 
	confirmed: confirmedColor, 
	recovered: recoveredColor, 
	deaths: deathsColor 
};

let [countryColor, countryStrokeColor, buttonStrokeColor, countryHoverColor, activeCountryColor] = [
	'#3b3b3b',
	'#000000',
	'#ffffff',
	'#1b1b1b',
	'#0f0f0f',
].map(item => am4core.color(item));

let currentIndex;
let currentCountry = "World";
let lastDate = new Date(covid_total_timeline[covid_total_timeline.length - 1].date);
let currentDate = lastDate;
let currentPolygon;
let countryDataTimeout;

let list = covid_world_timeline[0].list;

// active cases in world data
for (let i = 0; i < covid_total_timeline.length; i++) {
	let di = covid_total_timeline[i];
	di.active = di.confirmed - di.recovered;
}

function getSlideData(index) {
	if (index === undefined) {
		index = covid_world_timeline.length - 1;
	}
	let data = covid_world_timeline[index];
	return data;
}
	// get slide data
	var slideData = getSlideData();
	// as we will be modifying raw data, make a copy
	var mapData = JSON.parse(JSON.stringify(slideData.list));
	var max = { 
		confirmed: 0, 
		recovered: 0, 
		deaths: 0 
	};

	// + the last day
	for (let i = 0; i < mapData.length; i++) {
		let di = mapData[i];
		if (di.confirmed > max.confirmed) {
			max.confirmed = di.confirmed;
		}
		if (di.recovered > max.recovered) {
			max.recovered = di.recovered;
		}
		if (di.deaths > max.deaths) {
			max.deaths = di.deaths
		}
		max.active = max.confirmed;
	}

	// https://www.amcharts.com/docs/v4/concepts/svg-engine/containers/
	let container = am4core.create("chartdiv", am4core.Container);
	container.width = am4core.percent(100);
	container.height = am4core.percent(140);
	container.background.fill = am4core.color("#121212");
	container.background.fillOpacity = 1;

	// MAP CHART https://www.amcharts.com/docs/v4/chart-types/map/
	let mapChart = container.createChild(am4maps.MapChart);
	mapChart.height = am4core.percent(80);
	mapChart.zoomControl = new am4maps.ZoomControl();
	mapChart.zoomControl.align = "right";
	mapChart.zoomControl.marginRight = 15;
	mapChart.zoomControl.valign = "middle";

	// by default minus button
	mapChart.zoomControl.minusButton.events.on("hit", showWorld);
	mapChart.seriesContainer.background.events.on("hit", showWorld);
	mapChart.seriesContainer.background.events.on("over", resetHover);
	mapChart.seriesContainer.background.fillOpacity = 0;
	mapChart.zoomEasing = am4core.ease.sinOut;

	// https://www.amcharts.com/docs/v4/chart-types/map/#Map_data 
	// https://github.com/amcharts/amcharts4-geodata
	mapChart.geodata = am4geodata_worldLow;

	// Map polygon series (country areas)
	let polygonSeries = mapChart.series.push(new am4maps.MapPolygonSeries());
	polygonSeries.dataFields.id = "id";
	polygonSeries.useGeodata = true;
	polygonSeries.nonScalingStroke = true;
	polygonSeries.strokeWidth = 0.5;
	polygonSeries.calculateVisualCenter = true;

	let polygonTemplate = polygonSeries.mapPolygons.template;
	polygonTemplate.fill = countryColor;
	polygonTemplate.fillOpacity = 1
	polygonTemplate.stroke = countryStrokeColor;
	polygonTemplate.strokeOpacity = 0.15
	polygonTemplate.setStateOnChildren = true;

	polygonTemplate.events.on("hit", handleCountryHit);
	polygonTemplate.events.on("over", handleCountryOver);
	polygonTemplate.events.on("out", handleCountryOut);

	// pacific - centered map
	mapChart.deltaLongitude = -10;

	// states
	let polygonHoverState = polygonTemplate.states.create("hover");
	polygonHoverState.properties.fill = countryHoverColor;

	let polygonActiveState = polygonTemplate.states.create("active")
	polygonActiveState.properties.fill = activeCountryColor;

	// Bubble series
	let bubbleSeries = mapChart.series.push(new am4maps.MapImageSeries());
	bubbleSeries.data = mapData;
	bubbleSeries.dataFields.value = "confirmed";
	bubbleSeries.dataFields.id = "id";

	// adjust tooltip
	bubbleSeries.tooltip.animationDuration = 0;
	bubbleSeries.tooltip.showInViewport = false;
	bubbleSeries.tooltip.background.fillOpacity = 0.2;
	bubbleSeries.tooltip.getStrokeFromObject = true;
	bubbleSeries.tooltip.getFillFromObject = false;
	bubbleSeries.tooltip.background.fillOpacity = 0.2;
	bubbleSeries.tooltip.background.fill = am4core.color("#000000");

	let imageTemplate = bubbleSeries.mapImages.template;
	imageTemplate.nonScaling = true;
	imageTemplate.strokeOpacity = 0;
	imageTemplate.fillOpacity = 0.5;
	imageTemplate.tooltipText = "{name}: [bold]{value}[/]";

	imageTemplate.adapter.add("tooltipY", function(tooltipY, target) {
		return -target.children.getIndex(0).radius;
	})

	imageTemplate.events.on("over", handleImageOver);
	imageTemplate.events.on("out", handleImageOut);
	imageTemplate.events.on("hit", handleImageHit);

	let imageHoverState = imageTemplate.states.create("hover");
	imageHoverState.properties.fillOpacity = 1;

	// add circle inside the image
	let circle = imageTemplate.createChild(am4core.Circle);
	circle.hiddenState.properties.scale = 0.0001;
	circle.hiddenState.transitionDuration = 2000;
	circle.defaultState.transitionDuration = 2000;
	circle.defaultState.transitionEasing = am4core.ease.elasticOut;
	
	circle.applyOnClones = true;

	// bubbles of a different width
	bubbleSeries.heatRules.push({
		"target": circle,
		"property": "radius",
		"min": 3,
		"max": 30,
		"dataField": "value"
	})

	// when dataitems validated, hide 0 value bubbles
	bubbleSeries.events.on("dataitemsvalidated", function() {
		bubbleSeries.dataItems.each((dataItem) => {
			var mapImage = dataItem.mapImage;
			var circle = mapImage.children.getIndex(0);
			if (mapImage.dataItem.value == 0) {
				circle.hide(0);
			} else if (circle.isHidden || circle.isHiding) {
				circle.show();
			}
		})
	})

	imageTemplate.adapter.add("latitude", function(latitude, target) {
		let polygon = polygonSeries.getPolygonById(target.dataItem.id);
		if (polygon) {
			return polygon.visualLatitude;
		}
		return latitude;
	})

	imageTemplate.adapter.add("longitude", function(longitude, target) {
		let polygon = polygonSeries.getPolygonById(target.dataItem.id);
		if (polygon) {
			return polygon.visualLongitude;
		}
		return longitude;
	})

	// buttons & chart container
	let buttonsAndChartContainer = container.createChild(am4core.Container);
	buttonsAndChartContainer.layout = "vertical";
	buttonsAndChartContainer.height = am4core.percent(40);
	buttonsAndChartContainer.width = am4core.percent(100);
	buttonsAndChartContainer.valign = "bottom";

	// country name and buttons container
	let nameAndButtonsContainer = buttonsAndChartContainer.createChild(am4core.Container)
	nameAndButtonsContainer.width = am4core.percent(100);
	nameAndButtonsContainer.padding(0, 10, 5, 20);
	nameAndButtonsContainer.layout = "horizontal";

	let countryName = nameAndButtonsContainer;

	// buttons container
	let buttonsContainer = nameAndButtonsContainer.createChild(am4core.Container);
	buttonsContainer.layout = "grid";
	buttonsContainer.width = am4core.percent(100);
	buttonsContainer.x = 10;
	buttonsContainer.contentAlign = "right";

	let chartAndSliderContainer = buttonsAndChartContainer;
	let sliderContainer = chartAndSliderContainer;

	let slider = sliderContainer.createChild(am4core.Slider);
	slider.width = am4core.percent(0);
	slider.events.on("rangechanged", function(event) {
		let index = Math.round(covid_world_timeline.length - 1);
		updateMapData(getSlideData(index).list);
		updateTotals(index);
	})

	// BOTTOM CHART 
	let lineChart = chartAndSliderContainer.createChild(am4charts.XYChart);
	lineChart.data = JSON.parse(JSON.stringify(covid_total_timeline));

	let dateAxis = lineChart.xAxes.push(new am4charts.DateAxis());
	// value axis https://www.amcharts.com/docs/v4/concepts/axes/value-axis/
	let valueAxis = lineChart.yAxes.push(new am4charts.ValueAxis());

	// cursor https://www.amcharts.com/docs/v4/concepts/chart-cursor/
	lineChart.cursor = new am4charts.XYCursor();
	lineChart.cursor.behavior = "none";

	// https://www.amcharts.com/docs/v4/concepts/legend/	
	lineChart.legend = new am4charts.Legend();
	lineChart.legend.parent = lineChart.plotContainer;
	lineChart.legend.labels.template.fill = textColor;

	// create series
	let activeSeries = addSeries("active", activeColor);
	let confirmedSeries = addSeries("confirmed", confirmedColor);
	let recoveredSeries = addSeries("recovered", recoveredColor);
	let deathsSeries = addSeries("deaths", deathsColor);
	let series = { 
		active: activeSeries, 
		confirmed: confirmedSeries, 
		recovered: recoveredSeries, 
		deaths: deathsSeries 
	};

	function addSeries(name, color) {
		let series = lineChart.series.push(new am4charts.LineSeries())
		series.dataFields.valueY = name;
		series.dataFields.dateX = "";
		series.minBulletDistance = 10;
		series.hideTooltipWhileZooming = true;
		// tooltip setup
		series.tooltip.pointerOrientation = "down";
		series.tooltip.getStrokeFromObject = true;
		series.tooltip.getFillFromObject = false;
		series.tooltip.background.fillOpacity = 0.2;
		series.tooltip.background.fill = am4core.color("#000000");
		series.tooltip.dy = -4;
		series.tooltip.fontSize = "0.8em";
		series.tooltipText = "{valueY}";

		return series;
	}

	let activeButton = addButton("active", activeColor);
	let confirmedButton = addButton("confirmed", confirmedColor);
	let recoveredButton = addButton("recovered", recoveredColor);
	let deathsButton = addButton("deaths", deathsColor);
	let buttons = { 
		active: activeButton, 
		confirmed: confirmedButton, 
		recovered: recoveredButton, 
		deaths: deathsButton 
	};

	function addButton(name, color) {
		let button = buttonsContainer.createChild(am4core.Button)
		button.label.valign = "middle"
		button.fontSize = "1em";
		button.background.strokeOpacity = 0.3
		button.background.fillOpacity = 0;
		button.background.stroke = buttonStrokeColor;
		button.background.padding(2, 3, 2, 3);
		button.states.create("active");
		button.setStateOnChildren = true;
		button.label.fill = textColor;

		let activeHoverState = button.background.states.create("hoverActive");
		activeHoverState.properties.fillOpacity = 0;

		let circle = new am4core.Circle();
		circle.radius = 8;
		circle.fillOpacity = 0.3;
		circle.fill = buttonStrokeColor;
		circle.strokeOpacity = 0;
		circle.valign = "middle";
		circle.marginRight = 5;
		button.icon = circle;
		button.dummyData = name;

		let circleActiveState = circle.states.create("active");
		circleActiveState.properties.fill = color;
		circleActiveState.properties.fillOpacity = 0.5;

		button.events.on("hit", handleButtonClick);
		return button;
	}

	function handleButtonClick(event) {
		changeDataType(event.target.dummyData);
	}

	function changeDataType(name) {
		let activeButton = buttons[name];
		activeButton.isActive = true;
		for (let key in buttons) {
			if (buttons[key] != activeButton) {
				buttons[key].isActive = false;
			}
		}
		// tell series new field name
		bubbleSeries.dataFields.value = name;
		bubbleSeries.invalidateData();
		// change color of bubbles
		bubbleSeries.mapImages.template.fill = colors[name];
		bubbleSeries.mapImages.template.stroke = colors[name];
		// first child is circle
		bubbleSeries.mapImages.template.children.getIndex(0).fill = colors[name];

		// show series
		let activeSeries = series[name];
		activeSeries.show();
		for (let key in series) {
			if (series[key] != activeSeries) {
				series[key].hide();
			}
		}
		// update maxValue
		bubbleSeries.heatRules.getIndex(0).maxValue = max[name];
	}

	function selectCountry(mapPolygon) {
		resetHover();
		polygonSeries.hideTooltip();
		if (currentPolygon == mapPolygon) {
			currentPolygon.isActive = false;
			currentPolygon = undefined;
			showWorld();
			return;
		}
		currentPolygon = mapPolygon;
		currentCountry = mapPolygon.dataItem.dataContext.name;
		// make others inactive
		polygonSeries.mapPolygons.each(function(polygon) {
			polygon.isActive = false;
		})

		if (countryDataTimeout) {
			clearTimeout(countryDataTimeout);
		}

		updateTotals(currentIndex);

		mapPolygon.isActive = true;
		mapChart.zoomToMapObject(mapPolygon);
	}

	function rollOverCountry(mapPolygon) {
		resetHover();
		if (mapPolygon) {
			mapPolygon.isHover = true;
			let image = bubbleSeries.getImageById(mapPolygon.dataItem.id);
			if (image) {
				image.dataItem.dataContext.name = mapPolygon.dataItem.dataContext.name;
				image.isHover = true;
			}
		}
	}

	function rollOutCountry(mapPolygon) {
		let image = bubbleSeries.getImageById(mapPolygon.dataItem.id)
		resetHover();
		if (image) {
			image.isHover = false;
		}
	}

	function showWorld() {
		currentCountry = "World";
		currentPolygon = undefined;
		resetHover();
		if (countryDataTimeout){
			clearTimeout(countryDataTimeout);
		}
		polygonSeries.mapPolygons.each(function(polygon) {
			polygon.isActive = false;
		})
	}

	function updateTotals(index) {
		if (!isNaN(index)) {
			let di = covid_total_timeline[index];
			let date = new Date(di.date);
			currentDate = date;

			for (let key in buttons) {
				buttons[key].label.text = capitalizeFirstLetter(key) + ": " + lineChart.data[index][key];
			}
			currentIndex = index;
		}
	}

	function updateMapData(data) {
		bubbleSeries.dataItems.each(function(dataItem) {
			dataItem.dataContext.confirmed = 0;
			dataItem.dataContext.deaths = 0;
			dataItem.dataContext.recovered = 0;
			dataItem.dataContext.active = 0;
		})
		for (let i = 0; i < data.length; i++) {
			let di = data[i];
			let image = bubbleSeries.getImageById(di.id);
			if (image) {
				image.dataItem.dataContext.confirmed = di.confirmed;
				image.dataItem.dataContext.deaths = di.deaths;
				image.dataItem.dataContext.recovered = di.recovered;
				image.dataItem.dataContext.active = di.confirmed - di.recovered;
			}
		}
		bubbleSeries.invalidateRawData();
	}

	function capitalizeFirstLetter(string) {
		return string.charAt(0).toUpperCase() + string.slice(1);
	}

	function handleImageOver(event) {
		rollOverCountry(polygonSeries.getPolygonById(event.target.dataItem.id));
	}

	function handleImageOut(event) {
		rollOutCountry(polygonSeries.getPolygonById(event.target.dataItem.id));
	}

	function handleImageHit(event) {
		selectCountry(polygonSeries.getPolygonById(event.target.dataItem.id));
	}		

	function handleCountryHit(event) {
		selectCountry(event.target);
	}

	function handleCountryOver(event) {
		rollOverCountry(event.target);
	}

	function handleCountryOut(event) {
		rollOutCountry(event.target);
	}

	function resetHover() {
		polygonSeries.mapPolygons.each(function(polygon) {
			polygon.isHover = false;
		})
		bubbleSeries.mapImages.each(function(image) {
			image.isHover = false;
		})
	}

	changeDataType("active");