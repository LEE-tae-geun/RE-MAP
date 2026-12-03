// DB 왕복 지연 흉내 프록시
//
//   node perf/tools/latency-proxy.mjs [지연ms=1] [듣는포트=3307] [MySQL포트=3306]
//   java -jar ... --spring.profiles.active=perf --spring.datasource.url=jdbc:mysql://localhost:3307/remap_perf?serverTimezone=Asia/Seoul&characterEncoding=UTF-8
//
// 노트북에서는 앱과 MySQL 이 같은 컴퓨터라 쿼리 한 번 왕복이 0.1ms 정도다. 그래서 "쿼리 수를 줄인" 효과가 응답 시간에 안 보인다.
// 실제 배포에서는 DB 가 다른 서버에 있어 쿼리마다 네트워크 왕복 시간이 붙는다.
// 이 프록시는 앱 ↔ MySQL 사이에서 오가는 데이터를 방향마다 지연ms 만큼 늦게 전달해서 그 상황을 흉내 낸다.
// (지연 1ms 면 왕복 약 2ms. 같은 데이터센터보다는 느리고, 다른 지역 DB 보다는 빠른 정도)
// 한 방향 안에서 순서는 그대로 지킨다.
import net from 'node:net';

const DELAY = Number(process.argv[2] ?? 1);
const LISTEN = Number(process.argv[3] ?? 3307);
const TARGET = Number(process.argv[4] ?? 3306);

function delayedPipe(from, to) {
  // 순서를 지키기 위해 큐에 쌓고, 각 조각은 받은 시각 + DELAY 이후에 보낸다.
  // setTimeout 은 Windows 에서 타이머 해상도가 거칠어(최대 약 15ms) 1ms 를 못 맞춘다.
  // 그래서 보낼 데이터가 있는 동안만 setImmediate 로 시각을 확인한다. (그동안 CPU 코어 하나를 씀)
  const queue = [];
  let polling = false;
  const poll = () => {
    const now = performance.now();
    while (queue.length && queue[0].at <= now) to.write(queue.shift().data);
    if (queue.length) setImmediate(poll);
    else polling = false;
  };
  from.on('data', (data) => {
    queue.push({ at: performance.now() + DELAY, data });
    if (!polling) {
      polling = true;
      setImmediate(poll);
    }
  });
  from.on('end', () => to.end());
  from.on('error', () => to.destroy());
}

net
  .createServer((client) => {
    client.setNoDelay(true);
    const server = net.connect(TARGET, '127.0.0.1');
    server.setNoDelay(true);
    delayedPipe(client, server);
    delayedPipe(server, client);
    server.on('error', () => client.destroy());
    client.on('error', () => server.destroy());
  })
  .listen(LISTEN, () => console.log(`지연 프록시: localhost:${LISTEN} → MySQL:${TARGET}, 방향마다 ${DELAY}ms`));
