const totalTd = document.querySelector('.total');
const deliveryTd = document.querySelector('.delivery');
const withdrawTd = document.querySelector('.withdraw');
const deliveryTbody = document.querySelector("#tabela tbody");
const spanErrors = document.querySelector('#errors');
let option = 0;

function adicionarLinha (ordersDelivery) {
  ordersDelivery.forEach(orderDelivery => {
    const tr = document.createElement("tr");

    const idDelivery = orderDelivery?.id || '';
    const totalDelivery = orderDelivery?.total.toFixed(2) || '';
    const status = orderDelivery?.status || '';
    const fee = orderDelivery?.fee || '';
    const { is_ifood } = orderDelivery;

    tr.innerHTML = `
      <td class="id-delivery ${ is_ifood ? 'ifood' : '' }">${ idDelivery }</td>
      <td class="total-delivery">${ totalDelivery }</td>
      <td class="motoboy">N/A</td>
      <td class="status">${ status }</td>
      <td class="fee">${ fee }</td>
    `; 

    const statusTd = tr.querySelector('.status');
    statusTd.addEventListener('click', updateStatus);

    const motoboyTd = tr.querySelector('.motoboy');
    motoboyTd.addEventListener('click', listenerMotoboy);
    
    deliveryTbody.appendChild(tr);
  })
}

function keydownListenerMotoboy (evt) {
  const { key, ctrlKey } = evt;
  const tdSelected = document.querySelector('.selected');

  if (key.toLowerCase() === 'x' && ctrlKey) {
    tdSelected.innerText = '';
    return;
  }

  if (key === 'Backspace') {
    tdSelected.innerText = tdSelected.innerText.slice(0, -1);
  }

  const motoboysTds = [...document.querySelectorAll('.motoboy')];
  const currentMotoboyIndex = motoboysTds.findIndex((motoboyTd) => {
    if (motoboyTd.classList.contains('selected')) return true;
  });

  console.log('index: ' + currentMotoboyIndex)

  if (key === 'Enter' && ctrlKey) {
    const previousMotoboyTd = motoboysTds[currentMotoboyIndex-1];

    if (currentMotoboyIndex -1 === -1) return;

    previousMotoboyTd.classList.add('selected');
    tdSelected.classList.remove('selected');
  }

  if (key === 'Enter' && !ctrlKey) {
    const nextMotoboyTd = motoboysTds[currentMotoboyIndex+1];

    if (currentMotoboyIndex +1 === motoboysTds.length) return;

    nextMotoboyTd.classList.add('selected');
    tdSelected.classList.remove('selected');
  }

  if (key.length > 1 || tdSelected.innerText.length > 8) return;
  tdSelected.innerText += key;
}

const es = new EventSource("/update-orders");
es.addEventListener('tick', (e) => {
  const newOrdersDelivery = JSON.parse(e.data);

  adicionarLinha(newOrdersDelivery);
});
  
async function updateStatus () {
  const id = Number(this.parentNode.querySelector('.id-delivery').innerText);

  console.log(id);

  const response = await fetch('/update-status', {
    headers: {
      'Content-Type': 'application/json'
    },
    method: 'POST',
    body: JSON.stringify({ id }),
  });

  const { status } = await response.json(); 

  this.innerText = status;
}

document.addEventListener('DOMContentLoaded', () => {
  const statusTds = [...document.querySelectorAll('.status')];
  statusTds.forEach(statsuTd => {
    statsuTd.addEventListener('click', updateStatus);
  })
  const motoboyTds = [...document.querySelectorAll('.motoboy')];
  motoboyTds.forEach(motoboyTd => {
    motoboyTd.addEventListener('click', function (event) {
      event.stopPropagation();

      if (this.classList.contains('selected')) return;

      const tdSelected = document.querySelector('.selected');

      if (tdSelected) {
        tdSelected.classList.remove('selected');
        document.removeEventListener('keydown', keydownListenerMotoboy);
      }

      if (this.innerText === 'N/A') {
        this.innerText = '';
      }

      this.classList.add('selected');
      document.addEventListener('keydown', keydownListenerMotoboy);
    })
  })

  document.addEventListener('click', (event) => {
    const tdSelected = document.querySelector('.selected');
    if (!tdSelected) return;

    tdSelected.classList.remove('selected');
    document.removeEventListener('keydown', keydownListenerMotoboy);
  })
});