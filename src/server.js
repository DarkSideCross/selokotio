const path = require('node:path');
const express = require('express');
const { BD } = require('./acess-bd');
const { SECONDS_TO_REQUEST } = require('./config/config.json');
const { getServerOrders, filterNewOrders, calculateResult } = require('./orders-tools');
let OPEN = false;

const app = express();

app.set('views', path.resolve(__dirname, '../views'));
app.set('view engine', 'ejs');
app.use(express.static(path.resolve(__dirname, '../static')));
app.use(express.json());

app.get('/', async (req, res) => {
    res.render('index', { 
        ordersDelivery: await BD.getOrdersBD('ENTREGA'),
        ordersWithdrawLength: (await BD.getOrdersBD('RETIRADA')).length
    });
});

app.get('/update-orders', async (req, res) => {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders?.();

    
    if (!OPEN) {
        global.tick = (newOrdersDelivery) => {
            res.write('event: tick\n');
            res.write(`data: ${JSON.stringify(newOrdersDelivery)}\n\n`);
        }
        OPEN = true;
    }
});

app.post('calculate-total', async (req, res) => {
    const ordersWithdraw = req.body;
    const nonExistentOrders = await BD.updateOrdersBD(ordersWithdraw);

    if (nonExistentOrders) {
        res.json({
            sucess: false,
            nonExistentOrders
        })
        return;
    } 

    res.json({
        sucess: true,
        result: calculateResult()
    })
});

app.post('/update-status', async (req, res) => {
    const { id } = req.body;
    
    const status = await BD.updateStatus(id);
    
    res.json({ status });
});

app.post('/motoboy', async (req, res) => {
    const { id, motoboy } = req.body;
    await BD.setMotoboyBD(id, motoboy);
    res.json({ sucess: true });
});

(async () => {
    if (process.argv[2] === 'reset') {
        await BD.resetOrdersBD();
        await BD.resetResultBD();
        await BD.setOrdersBD(
            await getServerOrders()
        );   
    } 
    return
})().then(() => {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`LOCALHOST:${PORT}`);

        setInterval(async () => {
            const currentOrders = await getServerOrders();
            const ORDERS_BD = await BD.getOrdersBD();
            const newOrders = filterNewOrders(ORDERS_BD, currentOrders);
            await BD.setNewOrdersBD(newOrders);
            
            if (OPEN) {
                const newOrdersDelivery = newOrders.filter(newOrder => newOrder.type === 'ENTREGA');
                tick(newOrdersDelivery);
            }
        }, SECONDS_TO_REQUEST * 1000)
    })
})