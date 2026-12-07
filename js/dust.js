const API_URL = 'https://apis.data.go.kr/B552584/ArpltnInforInqireSvc/getCtprvnRltmMesureDnsty';
const USE_SAMPLE = SERVICE_KEY.startsWith('여기에');

async function getItems(sido) {
  if (USE_SAMPLE) {
    return SAMPLE_DATA.response.body.items;
  }
  const params = new URLSearchParams({
    serviceKey: SERVICE_KEY,
    returnType: 'json',
    sidoName: sido,
    numOfRows: 100,
    pageNo: 1,
    ver: '1.0',
  });
  const res = await fetch(API_URL + '?' + params);
  const data = await res.json();
  if (!data.response) {
    throw new Error(data.OpenAPI_ServiceResponse.cmmMsgHeader.returnAuthMsg);
  }
  return data.response.body.items;
}

function toNumber(text) {
  const n = parseInt(text);
  return Number.isNaN(n) ? null : n;
}

function gradeOf(pm10) {
  if (pm10 === null) return { text: '점검중', cls: 'off' };
  if (pm10 <= 30) return { text: '좋음', cls: 'good' };
  if (pm10 <= 80) return { text: '보통', cls: 'normal' };
  if (pm10 <= 150) return { text: '나쁨', cls: 'bad' };
  return { text: '매우나쁨', cls: 'worst' };
}

const select = document.querySelector('#sido');
const status = document.querySelector('#status');
const summary = document.querySelector('#summary');
const cards = document.querySelector('#cards');

function drawCards(items) {
  cards.innerHTML = '';
  items.forEach((item) => {
    const pm10 = toNumber(item.pm10Value);
    const pm25 = toNumber(item.pm25Value);
    const g = gradeOf(pm10);

    const card = document.createElement('div');
    card.className = 'card ' + g.cls;
    card.innerHTML = `
      <h3>${item.stationName}</h3>
      <div class="num">${pm10 === null ? '-' : pm10} <small>㎍/㎥</small></div>
      <span class="badge">${g.text}</span>
      <p>초미세먼지 ${pm25 === null ? '-' : pm25}</p>
    `;
    cards.append(card);
  });
}

function drawSummary(items) {
  let total = 0;
  let count = 0;
  let top = null;
  let badCount = 0;
  items.forEach((item) => {
    const pm10 = toNumber(item.pm10Value);
    if (pm10 === null) return;
    total += pm10;
    count += 1;
    if (top === null || pm10 > toNumber(top.pm10Value)) top = item;
    if (pm10 > 80) badCount += 1;
  });
  if (count === 0) {
    summary.innerHTML = '';
    return;
  }
  summary.innerHTML = `
    <div>평균 미세먼지<b>${(total / count).toFixed(1)}</b></div>
    <div>가장 높은 곳<b>${top.stationName} ${top.pm10Value}</b></div>
    <div>나쁨 이상<b>${badCount}곳</b></div>
  `;
}

async function load(sido) {
  status.className = '';
  status.textContent = '불러오는 중...';
  try {
    const items = await getItems(sido);
    if (items.length === 0) {
      status.textContent = sido + '의 측정 자료가 없습니다.';
      summary.innerHTML = '';
      cards.innerHTML = '';
      return;
    }
    status.textContent = '측정 시각 ' + items[0].dataTime + ' · 측정소 ' + items.length + '곳';
    drawSummary(items);
    drawCards(items);
  } catch (err) {
    status.className = 'error';
    status.textContent = '불러오지 못했습니다 — ' + err.message;
  }
}

select.addEventListener('change', () => {
  load(select.value);
});

if (USE_SAMPLE) {
  select.disabled = true;
  document.querySelector('.top').insertAdjacentHTML('afterend',
    '<p class="sample-note">※ key.js에 인증키가 없어서 <b>샘플 데이터(서울, 숫자는 가짜)</b>로 보여 줍니다.</p>');
}

load(select.value);
