import sansImage from "../canvaspoc-interactivity/img/sans.js";
let pixelImage = new Image();
pixelImage.src = sansImage.src;

let mousePos = {x: 0, y: 0};
let backgroundColor = "black";
let backgroundImage = new Image();
const colors = ['rgba(255, 0 , 0, 1)', 'rgba(255, 127, 0, 1)', 'rgba(255, 255, 0, 1)', 'rgba(0, 255, 0, 1)', 'rgba(0, 0, 255, 1)', 'rgba(75, 0, 130, 1)', 'rgba(148, 0, 211, 1)'];
let animationId;
let particlesArray = [];
let trailAlpha = 0.05;
let controlsTextEle = document.getElementById("controlsText");
let backgroundEle = document.getElementById("background");
backgroundEle.style.opacity = "0.7";

//region setup
const canvas = document.getElementById('canvas');
const context = canvas.getContext('2d');

init(0.05);
//endregion

function init(alpha = 1, color = "black") {
    canvas.height = innerHeight / 1.2;
    canvas.width = innerWidth / 1.2;

    //Reset
    mousePos.x = -400;
    mousePos.y = -400;
    trailAlpha = alpha;
    backgroundColor = color;
    particlesArray = [];
    context.globalAlpha = 1;
    context.fillStyle = color;
    context.fillRect(0, 0, canvas.width, canvas.height);
}

//region image mapping
function mapImage(newImage) {
    //Als er geen achtergrond is, worden de lege pixels gelezen door getImageData (geen idee waarom). Dus ik maak een nieuwe achtergrond met dezelfde kleur als de achtergrond.
    context.globalAlpha = 1;
    context.fillStyle = "black";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.drawImage(newImage, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < canvas.height; y++) {
        if (Number.isInteger(y / imagePixelSize)) {
            for (let x = 0; x < canvas.width; x++) {
                if(Number.isInteger(x / imagePixelSize)) {
                    const red = pixels.data[(y * 4 * pixels.width) + (x * 4)];
                    const green = pixels.data[(y * 4 * pixels.width) + (x * 4 + 1)];
                    const blue = pixels.data[(y * 4 * pixels.width) + (x * 4 + 2)];
                    particlesArray.push(new ImageParticle(x, y, "rgb("+ red + "," + green + "," + blue + ")", imagePixelSize))
                }
            }
        }
    }
}
//endregion

//region particles
let imagePixelSize = 21;
let minImageMouseRadius = 100;
let maxImageMouseRadius = 10000;
let imageMouseRadius = minImageMouseRadius;
class ImageParticle {
    constructor(x, y, color, size) {
        /*
        this.x = x + canvas.width / 2 - backgroundImage.width * 2;
        this.y = y + canvas.height / 2 - backgroundImage.height * 2;
         */
        this.x = x;
        //this.y = y - canvas.height / 8;
        this.y = y;
        this.baseX = this.x;
        this.baseY = this.y;
        this.color = color;
        this.size = size;
        this.alpha = 1;
        this.density = (Math.random() * 10) + 2;
    }

    update() {
        //Formule voor collision detectie. Deze vergelijkt de afstand tussen de middelpunten van twee cirkels
        //d staat voor delta
        let dx = mousePos.x - this.x;
        let dy = mousePos.y - this.y;
        let distance = Math.sqrt(dx * dx + dy * dy);


        //region KRACHT BEREKENING
        //Bereken nu de kracht waarop de particle in een richting vliegt gebaseerd op de afstand
        //Een kleinere afstand betekend een grotere kracht
        //Deze twee nummers kunnen gebruikt worden om een richting te bepalen voor de particle
        let forceDirectionX = dx / distance;
        let forceDirectionY = dy / distance;

        //forceMultiplier versterkt de kracht die uitgeoefend wordt zodat particles kortbij sneller verplaatsen
        //Ook bepaal ik een maximale afstand waarop extra kracht uitgeoefend wordt. Boven dit nummer is forceMultiplier 0
        const maxDistance = imageMouseRadius;
        let forceMultiplier = (maxDistance - distance) / maxDistance;
        //Ervoor zorgen dat er geen negatieve multiplier ontstaat
        if (forceMultiplier < 0) forceMultiplier = 0;

        //Vermedigvuldig de forceMultiplier met de eerder berekende force en met de zwaarte van de particle (zwaardere particles gaan langzamer)
        let directionX = (forceDirectionX * forceMultiplier * this.density * 0.8);
        let directionY = (forceDirectionY * forceMultiplier * this.density * 0.8);
        //endregion


        //Wanneer de radius van de muis in de buurt van een particle komt
        if (distance < imageMouseRadius + this.size) {
            this.x -= directionX;
            this.y -= directionY;
        }
        //Wanneer de particle niet op zijn orginele positie staat
        else {
            if(this.x !== this.baseX) {
                //Bereken het verschil tussen de base positie en huidige positie en beweeg terug met een snelheid van 1/20 van de afstand per frame
                let dx = this.x - this.baseX;
                this.x -= dx/20;
            }
            if(this.y !== this.baseY) {
                let dy = this.y - this.baseY;
                this.y -= dy/20;
            }
        }
    }

    draw() {
        context.beginPath();
        context.fillStyle = this.color;
        context.rect(this.x, this.y, this.size, this.size);
        context.closePath();
        context.fill();
    }
}

let circleDistance = 0;
class CircleParticle {
    constructor() {
        this.centerX = mousePos.x;
        this.centerY = mousePos.y;
        this.size = Math.random() * 5 + 10;
        this.color = colors[randomIntFromRange(0, colors.length) - 1];
        this.velocity = 0.05;
        this.radians = Math.random() * Math.PI * 2;
        this.distanceFromCenter = randomIntFromRange(100, 300);
        this.x = this.centerX + Math.cos(this.radians) * this.distanceFromCenter;
        this.y = this.centerY + Math.sin(this.radians) * this.distanceFromCenter;
        this.lastPoint = {x: this.x, y: this.y};
        this.lastMousePos = {x: this.x, y: this.y};
        this.alpha = 1;
    }

    update() {
        this.lastPoint = {x: this.x, y: this.y};
        this.radians += this.velocity;

        //Het sleep effect heeft de huidige en laatste mouse positie nodig
        //Bepaal het verschil tussen de huidige en laaste muis positie en vermedigvuldig het met 0.05
        //Tel dit bij de laatste muispositie op totdat je de huidige positie bereikt. Het effect verplaatst zich nu met 5% van de afstand per tick in plaats van 100%
        this.lastMousePos.x += (mousePos.x - this.lastMousePos.x) * 0.05;
        this.lastMousePos.y += (mousePos.y - this.lastMousePos.y) * 0.05;
        this.x = this.lastMousePos.x + Math.cos(this.radians) * (this.distanceFromCenter + circleDistance);
        this.y = this.lastMousePos.y + Math.sin(this.radians) * (this.distanceFromCenter + circleDistance);
    }

    draw() {
        context.beginPath();
        context.strokeStyle = this.color;
        context.lineWidth = this.size;
        context.moveTo(this.lastPoint.x, this.lastPoint.y);
        context.lineTo(this.x, this.y);
        context.stroke();
        context.closePath();
    }
}

let umbrellaVertScale = 1;
let umbrellaSize = 150;
let umbrellaPos = {x: 0, y:0};
class UmbrellaParticle {
    constructor() {
        this.x = mousePos.x;
        this.y = mousePos.y;
        this.lastMousePos = {x: this.x, y: this.y};
        this.size = umbrellaSize;
        this.color = "orange";
        this.alpha = 1;
    }

    update() {
        this.lastMousePos.x += (mousePos.x - this.lastMousePos.x) * 0.05;
        this.lastMousePos.y += (mousePos.y - this.lastMousePos.y) * 0.05;
        this.x = this.lastMousePos.x;
        this.y = this.lastMousePos.y;

        umbrellaPos.x = this.x;
        umbrellaPos.y = this.y - this.size;
    }

    draw() {
        context.save();
        context.beginPath();
        context.scale(1, umbrellaVertScale);
        context.fillStyle = this.color;
        context.strokeStyle = "black";
        context.arc(this.x, (this.y - this.size) * (1 / umbrellaVertScale), this.size,Math.PI, Math.PI * 2);
        context.lineWidth = this.size / 20;
        context.stroke();
        context.fill();
        context.restore();

        context.beginPath();
        const stickWidth = this.size / 10;

        //Umbrella stick
        context.lineWidth = stickWidth;
        context.strokeStyle = "black";
        context.moveTo(this.x, this.y);
        context.lineTo(this.x, this.y - this.size);
        context.lineTo(this.x, this.y + this.size * 0.5);
        //Umbrella stick hook
        context.moveTo(this.x + stickWidth / 2, this.y + this.size * 0.5);
        context.lineTo(this.x - this.size * 0.3, this.y + this.size * 0.5);
        context.lineTo(this.x - this.size * 0.3, this.y + this.size * 0.3);
        context.stroke();
        //Umbrella stroke
        context.lineWidth = this.size / 20 / 2;
        context.moveTo(this.x - this.size, this.y - this.size);
        context.lineTo(this.x + this.size, this.y - this.size);
        context.stroke();

        context.closePath();
    }
}

class RainParticle{
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.weight = Math.random() * 2 + 7;
        this.maxWeight = this.weight;
        this.size = Math.random() * 1.5 + 1.5;
        this.color = "lightblue";
        this.wind = 2;
    }

    update() {
        this.x -= this.wind;
        this.y += this.weight;
        this.weight+=0.1;
        if (this.weight > this.maxWeight) this.weight = this.maxWeight;

        //Breng particles terug
        if (this.x < 0 || this.x > canvas.width || this.y > canvas.height) {
            this.wind = 2;
            this.y = 0;
            this.x = Math.random() * canvas.width;
        }

        //Hit detectie
        let dx = umbrellaPos.x - this.x;
        let dy = umbrellaPos.y - this.y;
        let distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < umbrellaSize * umbrellaVertScale + this.size && this.y < umbrellaPos.y) {
            this.weight = Math.random() * -2 - 1;
            if(this.x > umbrellaPos.x) {
                this.wind = Math.random() * -1 - 1;
            }
            else {
                this.wind = Math.random() + 1;
            }
        }
    }

    draw() {
        context.beginPath();
        context.fillStyle = this.color;
        context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        context.closePath();
        context.fill();
    }
}

//endregion

//region animate
function randomIntFromRange(min, max) {
    return Math.floor(Math.random() * (max - min + 1) + min);
}

function animate() {
    animationId = requestAnimationFrame(animate);
    //Deze globalaplha bepaald de trail effects van de particles
    context.globalAlpha = trailAlpha;
    context.fillStyle = backgroundColor;
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < particlesArray.length; i++) {
        //Deze globalAlpha bepaald de doorzichtigheid van particles
        if (particlesArray[i].alpha) {
            if (particlesArray[i].alpha <= 0) {
                particlesArray.splice(i, 1);
            } else {
                context.globalAlpha = particlesArray[i].alpha;
            }
        }
        particlesArray[i].update();
        particlesArray[i].draw();
        context.globalAlpha = trailAlpha;
    }
}
animate();


let mouseDown = false;
setInterval(function() {
    if (mouseDown) {
        if (circleDistance < 450) {
            circleDistance+=3;
        }
        imageMouseRadius = maxImageMouseRadius;
    }
    else if (!mouseDown) {
        if (circleDistance > 0) {
            circleDistance-=3;
        }
        imageMouseRadius = minImageMouseRadius;
    }
}, 1);
//endregion

//region events
//Effect knoppen
document.getElementById("circleButton").addEventListener("click", () => {
    init(0.3);
    controlsTextEle.innerText = "Control with mouse and increase size with left mouse button";
    particlesArray = [];
    for (let i = 0; i < 50; i++) {
        particlesArray.push(new CircleParticle());
    }
});

document.getElementById("imageButton").addEventListener("click", () => {
    trailAlpha = 0.5;
    backgroundColor = "rgb(0,17,51)"
    particlesArray = [];
    mousePos.x = -100;
    mousePos.y = -100;
    controlsTextEle.innerText = "Break with mouse and hold left mouse button to DESTROY EVERYTHING";
    backgroundImage.src = pixelImage.src;
    backgroundImage.onload = function () {
        mapImage(backgroundImage);
    }
});

document.getElementById("rainButton").addEventListener("click", () => {
    init(0.8, "rgb(0,17,51)");
    controlsTextEle.innerText = "Control with mouse";
    particlesArray = [];
    particlesArray.push(new UmbrellaParticle());
    for (let i = 0; i < 200; i++) {
        particlesArray.push(new RainParticle());
    }
});

document.getElementById("backgroundButton").addEventListener("click", () => {
    backgroundEle.style.opacity === "0.7" ? backgroundEle.style.opacity = "0.2" : backgroundEle.style.opacity = "0.7";
});

canvas.addEventListener("mousemove", (e) => {
    mousePos.x = e.offsetX;
    mousePos.y = e.offsetY;
})

canvas.addEventListener("mousedown", (e) => {
    mouseDown = true;
})

canvas.addEventListener("mouseup", (e) => {
    mouseDown = false;
})

window.addEventListener("resize", () => {
    init(0.05);
})
//endregion



