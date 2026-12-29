<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="Cờ Tướng V2" />
  <meta name="theme-color" content="#5c3415" />
  <link rel="manifest" href="./manifest.json" />
  <link rel="stylesheet" href="./style.css" />
  <title>Cờ Tướng V2</title>
</head>
<body>
  <main class="app">
    <header class="topbar">
      <h1>Cờ Tướng V2</h1>
      <div id="status" class="status">Lượt của bạn (Đỏ)</div>
    </header>

    <div class="board-wrap">
      <canvas id="board" aria-label="Bàn cờ tướng 9x10"></canvas>
    </div>

    <section class="controls">
      <label class="field">
        Độ khó
        <select id="depth">
          <option value="2">Dễ</option>
          <option value="3" selected>Vừa</option>
          <option value="4">Khó</option>
        </select>
      </label>
      <label class="field">
        Chữ quân
        <select id="labelMode">
          <option value="han" selected>Chữ Hán</option>
          <option value="vi">Chữ Việt</option>
        </select>
      </label>
      <button id="undoBtn" type="button">Đi lại</button>
      <button id="newBtn" type="button" class="primary">Ván mới</button>
    </section>
  </main>

  <script src="./app.js"></script>
</body>
</html>
