import WebGLRenderer from "../libs/WebGLRenderer.js";
import InputManager from "../libs/InputManager.js";
import EntityManager from "../libs/EntityManager.js";
import Counter from "../libs/Counter.js";
import Player from "./SimplePlayer.js";
import Turret from "./SimpleTurret.js";
import HomingBullet from "./HomingBullet.js";
import V3 from "../libs/V3.js";

export default class SimpleGame {
    constructor(){
        console.log('Hello, SimpleGame!');

        this.webGLRenderer = new WebGLRenderer('canvas',new V3(1920,1080, 1).scale(0.75));

        this.inputManager = new InputManager('canvas');
        this.entityManager = new EntityManager(this.webGLRenderer,this.inputManager);
        this.frameCounter = new Counter(0);

        let player = new Player();
        let turret = new Turret().setPosition(new V3(450,100));
        let turret2 = new Turret().setPosition(new V3(850,400)).setBulletType(HomingBullet);

        this.entityManager.addEntities([turret,turret2,player]);

        window.addEventListener('beforeunload',this.webGLRenderer.destroy);
        console.log(this)
    }
    async loop(dt, frame = 0) {
        let ms = Date.now()
        
        await this.run(dt,frame);
        this.draw(dt,frame);

        let newDt = Date.now() - ms;
        //console.log(`FPS: ${1000 / newDt}`);

        requestAnimationFrame(async ()=>{
            await this.loop(
                newDt,
                frame+1
            );
        });
    }
    async load(){
        await this.webGLRenderer.load();
        
        await this.webGLRenderer.pushImageToArray('./images/mimir.jpeg','mimir',0);
        await this.webGLRenderer.pushImageToArray('./images/gamer.webp','gamer',1);
        await this.webGLRenderer.pushImageToArray('./images/fih.jpg','fih',2);
        await this.webGLRenderer.pushImageToArray('./images/crazy.webp','angry',3);
        await this.webGLRenderer.pushImageToArray('./images/lost.webp','lost',4);
        await this.webGLRenderer.pushImageToArray('./images/tired.jpg','tired',5);
        await this.webGLRenderer.pushImageToArray('./images/doggo.png','hurt',6);
        
        const isMobile = window.matchMedia("(pointer: coarse)").matches;
        this.entityManager.init({isMobile: isMobile});
    }
    run(){
        this.frameCounter.count();
        this.entityManager.run();
    }
    draw(){
        this.webGLRenderer.draw();
        this.webGLRenderer.postProcess(this.frameCounter.currValue);
    }
}
