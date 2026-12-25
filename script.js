
const menuToggle = document.getElementById("menu-toggle");
const navigation = document.getElementById("navigation");
const form = document.getElementById("reservation-form");
const dateInput = document.getElementById("date");
const timeInput = document.getElementById("time");
const message = document.getElementById("form-message");
const backTop = document.getElementById("back-top");

let language = "es";
let lastMessage = null;

// NAVEGACIÓN MÓVIL

function closeMenu() {
    navigation.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.textContent = "☰";
    menuToggle.setAttribute(
        "aria-label",
        language === "es" ? "Abrir menú" : "Open menu"
    );
}

menuToggle.addEventListener("click", () => {
    if (navigation.classList.contains("open")) {
        closeMenu();
    } else {
        navigation.classList.add("open");
        menuToggle.textContent = "×";
        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute(
            "aria-label",
            language === "es" ? "Cerrar menú" : "Close menu"
        );
    }
});

navigation.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeMenu();
    }
});

document.addEventListener("click", event => {
    if (!event.target.closest(".header")) {
        closeMenu();
    }
});

// SISTEMA DE IDIOMAS

function setLanguage(lang) {
    language = lang === "en" ? "en" : "es";

    document.documentElement.lang = language;

    document.querySelectorAll("[data-es][data-en]").forEach(element => {
        element.textContent = element.dataset[language];
    });

    document.querySelectorAll("[data-placeholder-es]").forEach(element => {
        element.placeholder = language === "es"
            ? element.dataset.placeholderEs
            : element.dataset.placeholderEn;
    });

    document.querySelectorAll("[data-alt-es]").forEach(element => {
        element.alt = language === "es"
            ? element.dataset.altEs
            : element.dataset.altEn;
    });

    ["es", "en"].forEach(lang => {
        const button = document.getElementById(`lang-${lang}`);
        button.classList.toggle("active", lang === language);
        button.setAttribute("aria-pressed", String(lang === language));
    });

    document.title = language === "es"
        ? "La Terraza Latina | Gastronomía y Cultura"
        : "La Terraza Latina | Gastronomy and Culture";

    navigation.setAttribute(
        "aria-label",
        language === "es" ? "Navegación" : "Navigation"
    );

    backTop.setAttribute(
        "aria-label",
        language === "es" ? "Volver arriba" : "Back to top"
    );

    closeMenu();

    try {
        localStorage.setItem("terraza-language", language);
    } catch (error) {
        // La página funciona aunque el navegador bloquee el almacenamiento.
    }

    if (lastMessage) {
        renderMessage();
    }
}

document.getElementById("lang-es").addEventListener("click", () => {
    setLanguage("es");
});

document.getElementById("lang-en").addEventListener("click", () => {
    setLanguage("en");
});

try {
    setLanguage(localStorage.getItem("terraza-language") || "es");
} catch (error) {
    setLanguage("es");
}

// HORARIOS Y FECHAS
// Utilizamos la zona horaria del restaurante: Raleigh.

function restaurantNow() {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return {
        date: `${values.year}-${values.month}-${values.day}`,
        time: `${values.hour}:${values.minute}`
    };
}

function addDays(dateString, days) {
    const date = new Date(dateString + "T12:00:00Z");
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

function updateDateLimits() {
    const today = restaurantNow().date;

    dateInput.min = today;
    dateInput.max = addDays(today, 90);
}

function formatTime(value) {
    const [hours, minutes] = value.split(":").map(Number);
    const period = hours >= 12 ? "PM" : "AM";
    const displayHour = hours % 12 || 12;

    return `${displayHour}:${String(minutes).padStart(2, "0")} ${period}`;
}

function updateTimes() {
    const previous = timeInput.value;
    const now = restaurantNow();

    while (timeInput.options.length > 1) {
        timeInput.remove(1);
    }

    // Última reserva a las 9 PM.
    // El restaurante cierra a las 10 PM.

    for (let minutes = 720; minutes <= 1260; minutes += 30) {
        const hour = Math.floor(minutes / 60);
        const minute = minutes % 60;

        const value =
            String(hour).padStart(2, "0") + ":" +
            String(minute).padStart(2, "0");

        if (dateInput.value === now.date && value <= now.time) {
            continue;
        }

        const option = document.createElement("option");

        option.value = value;
        option.textContent = formatTime(value);

        timeInput.appendChild(option);
    }

    if ([...timeInput.options].some(option => option.value === previous)) {
        timeInput.value = previous;
    }
}

updateDateLimits();
updateTimes();

dateInput.addEventListener("change", updateTimes);

// MENSAJES DEL FORMULARIO

function showError(es, en) {
    lastMessage = {
        type: "error",
        es: es,
        en: en
    };

    renderMessage();
}

function renderMessage() {
    if (!lastMessage) {
        message.hidden = true;
        return;
    }

    message.hidden = false;
    message.className = lastMessage.type;

    if (lastMessage.type === "error") {
        message.textContent = lastMessage[language];
        return;
    }

    const reservation = lastMessage.reservation;

    const formattedDate = new Intl.DateTimeFormat(
        language === "es" ? "es-ES" : "en-US",
        {
            dateStyle: "long",
            timeZone: "UTC"
        }
    ).format(new Date(reservation.date + "T12:00:00Z"));

    const guests = reservation.guests;

    if (language === "es") {
        message.textContent =
            `¡Gracias, ${reservation.name}! ` +
            `Tu solicitud de prueba para ${guests} ` +
            `${guests === 1 ? "persona" : "personas"}, ` +
            `el ${formattedDate} a las ${formatTime(reservation.time)}, ` +
            `fue procesada correctamente. ` +
            `No se ha realizado una reserva real.`;
    } else {
        message.textContent =
            `Thank you, ${reservation.name}! ` +
            `Your test request for ${guests} ` +
            `${guests === 1 ? "guest" : "guests"} on ${formattedDate} ` +
            `at ${formatTime(reservation.time)} was processed successfully. ` +
            `No real reservation has been made.`;
    }
}

// VALIDACIÓN DE RESERVAS

form.addEventListener("input", () => {
    lastMessage = null;
    message.hidden = true;
});

form.addEventListener("submit", event => {
    event.preventDefault();

    updateDateLimits();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const date = dateInput.value;
    const time = timeInput.value;
    const guests = Number(document.getElementById("guests").value);

    if (name.length < 2 || !/[\p{L}]/u.test(name)) {
        showError(
            "Introduce un nombre válido.",
            "Please enter a valid name."
        );
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError(
            "Introduce un correo electrónico válido.",
            "Please enter a valid email address."
        );
        return;
    }

    if (!date || date < dateInput.min || date > dateInput.max) {
        showError(
            "Selecciona una fecha dentro de los próximos 90 días.",
            "Please select a date within the next 90 days."
        );
        return;
    }

    const selectedDate = new Date(date + "T12:00:00Z");

    if (selectedDate.getUTCDay() === 1) {
        showError(
            "El restaurante permanece cerrado los lunes.",
            "The restaurant is closed on Mondays."
        );
        return;
    }

    const now = restaurantNow();

    if (!time || time < "12:00" || time > "21:00") {
        showError(
            "Selecciona una hora válida.",
            "Please select a valid time."
        );
        return;
    }

    if (date === now.date && time <= now.time) {
        showError(
            "La hora seleccionada ya ha pasado.",
            "The selected time has already passed."
        );
        updateTimes();
        return;
    }

    if (!Number.isInteger(guests) || guests < 1 || guests > 8) {
        showError(
            "Selecciona entre 1 y 8 personas.",
            "Please select between 1 and 8 guests."
        );
        return;
    }

    lastMessage = {
        type: "success",
        reservation: {
            name: name,
            date: date,
            time: time,
            guests: guests
        }
    };

    form.reset();
    updateDateLimits();
    updateTimes();
    renderMessage();
});

// ANIMACIONES AL DESPLAZARSE

if (
    "IntersectionObserver" in window &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.08
    });

    document.body.classList.add("animations-enabled");

    document.querySelectorAll(".reveal").forEach(element => {
        observer.observe(element);
    });
}

// BOTÓN PARA VOLVER ARRIBA

window.addEventListener("scroll", () => {
    backTop.hidden = window.scrollY < 650;
}, {
    passive: true
});

backTop.addEventListener("click", () => {
    window.scrollTo({
        top: 0,
        behavior: window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches ? "auto" : "smooth"
    });
});
