import cards from './cards';
import category_images from './category';
import { modes, pages } from './func';

let mode = modes.train;
let current_page = pages.category;
let current_category = 1;

const toggle = document.getElementById('selector');
toggle.addEventListener('change', changeMode);

function changeMode() {
  if (mode == modes.train) {
    mode = modes.play;
  } else {
    mode = modes.train;
  }
  if (current_page == pages.cards) {
    createWordCards();
  }
}

const player = document.getElementById('player');
const player_results = document.getElementById('player_results');

const menu = document.getElementById('menu');
menu.addEventListener("mouseleave", onMenuMouseLeave);
menu.innerHTML = fillMenuList();

const burger = document.getElementById('burger');
const result = document.getElementById('result');
const cards_container = document.getElementById('cards_container');

const statistics = document.getElementById('statistics');
const reset = document.getElementById('reset');
reset.addEventListener('click', onResetStatistic);
const rep_btn = document.getElementById('rep_btn');
rep_btn.addEventListener('click', generateDifficultCards);

const win_fail = document.getElementById('win_fail');

function onMenuMouseLeave() {
  burger.checked = false;
}

function createWordsPlayHTML(c) {
  let htmlCode = "";
  for (let i = 0; i < cards[c].length; i += 1) {
    htmlCode += `<div class = "card_play" data-word="` + cards[c][i].word + `" style="background-image:url('./` + cards[c][i].image + `')"></div>`;
  }
  return htmlCode;
}

function createWordsTrainHTML(c) {
  let htmlCode = "";
  for (let i = 0; i < cards[c].length; i += 1) {
    htmlCode += `<div class="card"><div class="front"><div class="word_english">` +
      `<div class="word_image" style="background-image:url('./` + cards[c][i].image + `')"></div>` +
      `<div class="word_caption"><p>` + cards[c][i].word +
      `</p><button><img src="./img/rotate.svg"/></button>` +
      `</div></div></div><div class="back"><div class="word_russian">` +
      `<div class="word_image" style="background-image:url('./` + cards[c][i].image + `')"></div>` +
      `<div class="word_caption"><p>` + cards[c][i].translation + `</p></div></div></div></div>`;
  }
  return htmlCode;
}

let randomArray = [];
let errors = 0;
let common_errors = 0;

function startGame(evt) {
  errors = 0;
  randomArray = addArray(8);

  evt.target.innerHTML = "Repeat word";
  evt.target.style.backgroundColor = "#8d1a4f";
  evt.target.removeEventListener('click', startGame);
  evt.target.addEventListener('click', onRepeatWordClick);
  let child = cardsList.childNodes;
  for (let i = 0; i < child.length; i += 1) {                          
    child[i].addEventListener('click', guessWord);
    let src = cards[current_category][randomArray[0] - 1].audioSrc;
    playSound(src);
  }
}

function onRepeatWordClick() {
  let src = cards[current_category][randomArray[0] - 1].audioSrc;
  playSound(src);
}

function guessWord(evt) {
  if (evt.target.classList.contains('disabled') == true) {            
    return;
  }
  if (evt.target.dataset.word == cards[current_category][randomArray[0] - 1].word) {
    result.innerHTML = `<div class="star correct"></div>` + result.innerHTML;
    evt.target.classList.add('disabled');
    let wordStats = JSON.parse(localStorage.getItem(evt.target.dataset.word + "_" + cards[0][current_category - 1]));
    wordStats.play = wordStats.play + errors + 1;
    wordStats.errors = wordStats.errors + errors;
    localStorage.setItem(evt.target.dataset.word + "_" + cards[0][current_category - 1], JSON.stringify(wordStats));

    playResults("audio/correct.mp3");

    if (randomArray.length > 1) {
      randomArray.shift();
      errors = 0;
      setTimeout(playNextWord, 1000);
    } else {
      if (common_errors == 0) {
        setTimeout(playSuccess, 1000);
        setTimeout(showSuccess, 1000);
      } else {
        setTimeout(playFailure, 1000);
        setTimeout(showFailure, 1000);
      }

      errors = 0;
      result.innerHTML = "";
      btnStartGame.removeEventListener('click', onRepeatWordClick);
      btnStartGame.addEventListener('click', startGame);
      btnStartGame.style.display = "none";
      btnStartGame.style.backgroundColor = "#003c6f";
      btnStartGame.innerHTML = "Start game";
      let menu_items = menu.childNodes;
      for (let i = 0; i < menu_items.length; i += 1) {
        menu_items[i].firstElementChild.classList.remove("active");
        menu.firstChild.firstElementChild.classList.add('active');
      }
      setTimeout(createCategoryCards, 5000);
    }
  } else {
    errors += 1;
    common_errors += 1;
    playResults("audio/error.mp3");
    result.innerHTML = `<div class="star error"></div>` + result.innerHTML;
  }
}

function showSuccess() {
  createSmile(true);
}
function showFailure() {
  createSmile(false);
}

function createSmile(success) {
  let h_text = "";
  let src = "";
  if (success == true) {
    h_text = "You win!";
    src = "./img/success.jpg";
  } else {
    h_text = (common_errors > 1) ? common_errors + "errors" : "1 error";
    src = "./img/failure.jpg";
  }
  win_fail.innerHTML = `<h1 class="caption">` + h_text + 
  `</h1><img src="` + src + `" alt="reaction" />`;
  win_fail.style.display = "block";
  common_errors = 0;
  setTimeout(closeReaction, 5000);
}

function closeReaction() {
  win_fail.style.display = "none";
}

function playSuccess() {
  player_results.src = "./audio/success.mp3";
  player_results.play();
}

function playFailure() {
  player_results.src = "./audio/failure.mp3";
  player_results.play();
}

function playNextWord() {
  let src = cards[current_category][randomArray[0] - 1].audioSrc;
  playSound(src);
}
 
function fillMenuList() {
  let htmlCode = `<li><a class="active" href="#main">Main page</a></li>`;
  for (let i = 0; i < cards[0].length; i += 1) {
    htmlCode += `<li><a href="#cards" data-c="` + (i + 1) + `">` + cards[0][i] + `</a></li>`;
  }
  htmlCode += `<li><a href="#statistics">Statistics</a></li>`;
  return htmlCode;    
}

function onResetStatistic() {
  resetLocalStorage();
  createStat();
}

for (let i = 0; i < menu.childNodes.length; i += 1) {
  menu.childNodes[i].addEventListener('click', onMenuClick);
}

function onMenuClick(evt) {
  let obj = evt.currentTarget;
  let path = obj.children[0].href;
  let pos = path.indexOf('#');
  let link = path.substring(pos + 1);
  let menu_items = menu.childNodes;

  for (let i = 0; i < menu_items.length; i += 1) {
    menu_items[i].firstElementChild.classList.remove("active");
  }
  switch (link) {
    case 'main':
      menu.firstChild.firstElementChild.classList.add('active');    
      createCategoryCards();
      break;
    case 'cards':
      current_category = parseInt(obj.children[0].dataset.c);
      current_page = pages.cards;
      menu_items[current_category].firstElementChild.classList.add('active');
      createWordCards();
      break;
    case 'statistics':
      menu.lastChild.firstElementChild.classList.add('active');
      current_page = pages.statistics;
      createStat();
      break;
  }
  burger.checked = false;
}

initLocalStorage();

function initLocalStorage() {
  for (let i = 0; i < cards[0].length; i += 1) {
    for (let j = 0; j < cards[i + 1].length; j += 1) {
      if (localStorage.getItem(cards[i + 1][j].word + "_" + cards[0][i]) == undefined) {
        let obj = {};
        obj.train = 0;
        obj.play = 0;
        obj.errors = 0;
        let str = JSON.stringify(obj);
        localStorage.setItem(cards[i + 1][j].word + "_" + cards[0][i], str);
      }
    }
  }
}

function resetLocalStorage() {
  for (let i = 0; i < cards[0].length; i += 1) {
    for (let j = 0; j < cards[i + 1].length; j += 1) {
      let obj = {};
      obj.train = 0;
      obj.play = 0;
      obj.errors = 0;
      let str = JSON.stringify(obj);
      localStorage.setItem(cards[i + 1][j].word + "_" + cards[0][i], str);
    }
  }
}

const caption = document.getElementById("caption");
const cardsList = document.getElementById('cards');
createCategoryCards();
const btnStartGame = document.getElementById('game');
btnStartGame.addEventListener('click', startGame);

function createCategoryCards() {
  caption.innerText = "English for kids";
  cards_container.style.display = "block";
  statistics.style.display = "none";
  let htmlcode = "";
  for (let i = 0; i < cards[0].length; i += 1) {
    htmlcode += `<div class="category_card" data-c="` + (i + 1) + `">` + `<div class="category_card_background">` +
      `<div class="category_class_image" style="background-image:url('./img/` + category_images[i] + `.png')">` +
      `</div></div><div class="category_card_caption_container">` +
      `<p class="category_card_caption">` + cards[0][i] + `</p></div></div>`;
  }
  cardsList.innerHTML = htmlcode;
  let children = cardsList.childNodes;
  for (let i = 0; i < children.length; i += 1) {
    children[i].addEventListener('click', onCategoryCardClick);
  }
}

function onCategoryCardClick(evt) {
  current_category = parseInt(evt.currentTarget.dataset.c);
  current_page = pages.cards;
  createWordCards();
}

function createWordCards() {
  cards_container.style.display = "block";
  statistics.style.display = "none";
  caption.innerText = cards[0][current_category - 1];
  if (mode == modes.play) {
    cardsList.innerHTML = createWordsPlayHTML(current_category);
    btnStartGame.style.display = "block";
  } else {
    cardsList.innerHTML = createWordsTrainHTML(current_category);
    btnStartGame.style.display = "none";
    let btns = document.querySelectorAll('#cards button');
    for (let i = 0; i < btns.length; i += 1) {
      btns[i].addEventListener('click', onBtnRotateClick);
      cardsList.children[i].children[0].addEventListener('click', onClickTrainCard);
    }
  }
}

function onClickTrainCard(evt) {
  if (evt.target.parentElement.tagName != "BUTTON") {
    let obj = evt.currentTarget;
    let word = obj.children[0].children[1].innerText;
    let word_info = findWordInfo(word, current_category);
    playSound(word_info.audioSrc);
    let wordStats = JSON.parse(localStorage.getItem(word + "_" + cards[0][current_category - 1]));
    wordStats.train = wordStats.train + 1;
    localStorage.setItem(word + "_" + cards[0][current_category - 1], JSON.stringify(wordStats));    
  }
}

function onBtnRotateClick(evt) {
  let front_card = evt.currentTarget.parentElement.parentNode.parentElement;
  let back_card = evt.currentTarget.parentElement.parentNode.parentElement.nextElementSibling;
  front_card.classList.add("front_rotate");
  back_card.classList.add("back_rotate");
  back_card.addEventListener('mouseleave', onMouseLeave);
}

function onMouseLeave(evt) {
  let front_card = evt.currentTarget.previousElementSibling;
  let back_card = evt.currentTarget;  
  front_card.classList.remove("front_rotate");
  back_card.classList.remove("back_rotate");
  back_card.removeEventListener('mouseleave', onMouseLeave);
}

function createStat() {
  caption.innerText="Statistics";
  cards_container.style.display = "none";
  statistics.style.display = "block";
  let tb = document.getElementById("table-box");
  let htmlCode = `<table id="mytable"><thead><tr style="cursor:pointer"><th onclick="sortTable(0);">Category</th>` + 
    `<th onclick="sortTable(1);">Word</th><th onclick="sortTable(2);">Translation</th><th onclick="sortTable(3);">Train</th>` + 
    `<th onclick="sortTable(4);">Play</th><th onclick="sortTable(5);">Errors</th><th onclick="sortTable(6);">%</th></tr></thead><tbody>`;
  for (let i = 0; i < cards[0].length; i += 1) {
    for (let j = 0; j < cards[i + 1].length; j += 1) {
      let str = localStorage.getItem(cards[i + 1][j].word + "_" + cards[0][i]);
      let obj = JSON.parse(str);
      let errPercent = (obj.play != 0) ? Math.round(100 * obj.errors / obj.play) : 0;
      htmlCode += `<tr><td>` + cards[0][i] + `</td><td>` + cards[i + 1][j].word + `</td><td>` + cards[i + 1][j].translation + 
      `</td><td>` + obj.train + `</td><td>` + obj.play + `</td><td>` + obj.errors + `</td><td>` +  errPercent + `</td></tr>`;
    }
  }
  htmlCode += `</tbody</table>`;
  tb.innerHTML = htmlCode;
}

function playSound(src) {
  player.src = "./" + src;
  player.play();
}

function playResults(src) {
  player_results.src = "./" + src;
  player_results.play();
}

function findWordInfo(word, category) {
  let arr = cards[category];  
  for (let i = 0; i < arr.length; i += 1) {
    if (arr[i].word == word) {
      return cards[category][i];
    }
  }
  return null;
}

function addArray(n) {
  let num_array = [];
  let rand_array = [];
  for (let i = 1; i <= n; i += 1) {  
    num_array.push(i)
  }
  while (num_array.length != 1) {
    let rand = Math.ceil(Math.random() * num_array.length);
    rand_array.push(num_array[rand - 1]);
    num_array.splice(rand - 1, 1);
  }
  rand_array.push(num_array[0]);
  return rand_array;
}

let order = 1;

function sort_table(table, col) {
  order = order == 2 ? -1 : 2;
  let rows = table.tBodies[0].rows;
  let rleng = rows.length - 1;
  let arr = new Array();
  let i, j, cells, clen;
	for (i = 0; i < rleng; i += 1) {
		cells = rows[i].cells;
		clen = cells.length;
		arr[i] = new Array();
		for (j = 0; j < clen; j += 1) {
			arr[i][j] = cells[j].innerHTML;
		}
	}
	
	arr.sort(function(a, b)	{
		let retval = 0;
		var col1 = a[col].toLowerCase().replace(',', '').replace('$', '').replace(' usd', '')
		var col2 = b[col].toLowerCase().replace(',', '').replace('$', '').replace(' usd', '')    
		let f1 = parseFloat(col1);
		let f2 = parseFloat(col2);
		if (col1 != col2) {
			if ((f1 == col1) && (f2 == col2)) {
				retval = (f1 > f2) ? order : (-1 * order);
			} else {
				retval = (col1 > col2) ? order : (-1 * order);
			}
		}
		return retval;
	});
	for (let rowind = 0; rowind < rleng; rowind += 1) {
		for (let colind = 0; colind < arr[rowind].length; colind += 1) {
			table.tBodies[0].rows[rowind].cells[colind].innerHTML = arr[rowind][colind];
		}
	}
}

export function sortTable(n) {
	sort_table(document.getElementById("mytable"), n);
}    

function generateDifficultCards(c) {
  cards_container.style.display = "block";
  statistics.style.display = "none";
  let htmlCode = "";
  cardsList.innerHTML = createWordsPlayHTML(current_category);
  btnStartGame.style.display = "block";
  for (let i = 0; i < cards[c].length; i += 1) {
    htmlCode += `<div class = "card_play" data-word="` + cards[c][i].word + `" style="background-image:url('./` + cards[c][i].image + `')"></div>`;
  }
  return htmlCode;
}
