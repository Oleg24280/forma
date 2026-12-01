/* Студия керамики «Форма» — выбор формата и локальная проверка формы */

(function () {
  "use strict";

  // Единый источник данных о форматах: название и цена
  var FORMATS = {
    hand: { title: "Лепка руками", price: "1 800 ₽" },
    wheel: { title: "Гончарный круг", price: "2 400 ₽" }
  };

  var selectedFormat = null;

  var form = document.getElementById("request-form");
  var nameInput = document.getElementById("name");
  var contactInput = document.getElementById("contact");
  var nameError = document.getElementById("name-error");
  var contactError = document.getElementById("contact-error");
  var formatError = document.getElementById("format-error");
  var selectionStatus = document.getElementById("selection-status");
  var formFormat = document.getElementById("form-format");
  var formStatus = document.getElementById("form-status");
  var formatTitleInput = document.getElementById("format-title");
  var formatPriceInput = document.getElementById("format-price");
  var pickButtons = document.querySelectorAll("[data-pick]");

  // ---- Отображение цены из единого источника FORMATS ----
  function renderPrices() {
    document.querySelectorAll("[data-price]").forEach(function (el) {
      var key = el.getAttribute("data-price");
      if (FORMATS[key]) {
        el.textContent = FORMATS[key].price;
      }
    });
  }

  // ---- Сброс статуса и ошибок при любом изменении выбора или полей ----
  function clearStatus() {
    formStatus.hidden = true;
    formStatus.textContent = "";
    formStatus.classList.remove("is-ok", "is-error");
  }

  function clearFieldError(input, errorEl) {
    input.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
    errorEl.hidden = true;
  }

  function showFieldError(input, errorEl) {
    input.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
    errorEl.hidden = false;
  }

  // ---- Выбор формата: ровно один, переключение снимает прежний ----
  function selectFormat(key) {
    selectedFormat = key;

    document.querySelectorAll(".card").forEach(function (card) {
      var isSelected = card.getAttribute("data-format") === key;
      card.classList.toggle("is-selected", isSelected);
    });

    pickButtons.forEach(function (btn) {
      var isPicked = btn.getAttribute("data-pick") === key;
      btn.setAttribute("aria-pressed", isPicked ? "true" : "false");
    });

    formatError.hidden = true;

    // Обновляем обе строки из единого источника FORMATS
    var label = "Выбрано: " + FORMATS[key].title + " — " + FORMATS[key].price +
      ". Время согласуем после обращения.";
    selectionStatus.textContent = label;
    selectionStatus.hidden = false;
    formFormat.textContent = label;
    formFormat.classList.remove("placeholder");

    // Служебные поля для письма (Netlify Forms)
    formatTitleInput.value = FORMATS[key].title;
    formatPriceInput.value = FORMATS[key].price;

    clearStatus();
  }

  function clearFormat() {
    selectedFormat = null;

    document.querySelectorAll(".card").forEach(function (card) {
      card.classList.remove("is-selected");
    });

    pickButtons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", "false");
    });

    selectionStatus.hidden = true;
    formFormat.textContent = "Сначала выберите формат выше";
    formFormat.classList.add("placeholder");

    formatTitleInput.value = "";
    formatPriceInput.value = "";
  }

  pickButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-pick");
      if (selectedFormat === key) {
        clearFormat();
      } else {
        selectFormat(key);
      }
    });
  });

  // ---- Очистка прежнего статуса при вводе в поля ----
  [nameInput, contactInput].forEach(function (input) {
    input.addEventListener("input", function () {
      clearStatus();
      clearFieldError(
        input,
        input === nameInput ? nameError : contactError
      );
    });
  });

  // ---- Проверка по кнопке «Отправить заявку» ----
  form.addEventListener("submit", function (event) {
   // event.preventDefault();
    clearStatus();

    var nameValue = nameInput.value.trim();
    var contactValue = contactInput.value.trim();

    var firstInvalid = null;

    // 1. Выбранный формат
    if (!selectedFormat) {
      formatError.hidden = false;
      if (!firstInvalid) {
        firstInvalid = document.querySelector("[data-pick]");
      }
    } else {
      formatError.hidden = true;
    }

    // 2. Имя (после удаления пробелов по краям)
    if (!nameValue) {
      showFieldError(nameInput, nameError);
      if (!firstInvalid) firstInvalid = nameInput;
    } else {
      clearFieldError(nameInput, nameError);
    }

    // 3. Контакт (после удаления пробелов по краям)
    if (!contactValue) {
      showFieldError(contactInput, contactError);
      if (!firstInvalid) firstInvalid = contactInput;
    } else {
      clearFieldError(contactInput, contactError);
    }

    // Фокус на первый пропуск
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // Локальный просмотр (file:// или localhost): только проверка, без отправки
    var isLocal =
      location.protocol === "file:" ||
      location.hostname === "localhost" ||
      location.hostname === "127.0.0.1";

    if (isLocal) {
      formStatus.textContent =
        "Поля заполнены. В локальном просмотре заявка не отправляется.";
      formStatus.className = "form-status is-ok";
      formStatus.hidden = false;
      return;
    }

    // Отключаем кнопку, чтобы не отправить дважды
    var submitBtn = form.querySelector("[type=submit]");
    submitBtn.disabled = true;
    submitBtn.textContent = "Отправка…";

    // Собираем данные формы
    var formData = new FormData(form);

    // Отправляем через Netlify Forms (fetch)
    fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json" },
    body: new URLSearchParams(formData).toString()
})
    .then(function (response) {
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      formStatus.textContent = "Спасибо! Заявка отправлена — мы свяжемся с вами в ближайшее время.";
      formStatus.className = "form-status is-ok";
      formStatus.hidden = false;
      form.reset();
      clearFormat();
      // Очищаем ошибки
      [nameInput, contactInput].forEach(function (inp) {
        clearFieldError(inp, inp === nameInput ? nameError : contactError);
      });
    })
    .catch(function () {
      formStatus.textContent = "Произошла ошибка при отправке. Попробуйте ещё раз.";
      formStatus.className = "form-status is-error";
      formStatus.hidden = false;
    })
    .finally(function () {
      submitBtn.disabled = false;
      submitBtn.textContent = "Отправить заявку";
    });
  });

  renderPrices();
})();
