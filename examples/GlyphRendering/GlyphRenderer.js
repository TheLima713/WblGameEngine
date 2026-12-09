import WebGLRenderer from "../../libs/WebGLRenderer.js";
import Counter from "../../libs/Counter.js";
import Color from "../../libs/Color.js";
import V3 from "../../libs/V3.js";

class Grid {
    /** @type {WebGLRenderer} */
    renderer;
    position = V3.zero;
    scale = V3.one;
    rotation = 15;
    /** @type {V3[]} */
    rows = [];
    constructor(renderer, axisCount,ringCount = 1) {
        this.renderer = renderer;

        this.type = 'radial';
        this.axisCount = axisCount;
        this.ringCount = ringCount;

    }
    init() {
        if(this.type === 'radial') {
            for(let y=0;y<this.ringCount;y++) {
                this.rows[y] = [];
                for(let x=0;x<this.axisCount;x++) {
                    let ang = 2 * Math.PI * x/this.axisCount;
                    let pt = V3.zero;
                    pt = pt.add(new V3(
                        y * Math.cos(ang),
                        y * Math.sin(ang)
                    ));

                    this.rows[y][x] = {
                        point: pt,
                        size: 3,
                        color: Color.white
                    }
                }
            }
        }
        return this;
    }
    setPosition(position) {
        this.position = position;
        return this;
    }
    setScale(scale) {
        this.scale = scale;
        return this;
    }
    setRotation(rotation) {
        this.rotation = rotation;
        return this;
    }
    draw() {
        for(let y=0;y<this.ringCount;y++) {
            for(let x=0;x<this.axisCount;x++) {
                let pt = this.rows[y][x];
                let transformedPoint = this.projectPoint(pt.point);

                this.renderer.fillCircle(
                    transformedPoint,
                    pt.size,
                    {
                        color: pt.color
                    }
                );
            }
        }
    }
    /**
     * 
     * @param {V3} position 
     * @param {Number} maxReach 
     * @returns 
     */
    getClosestPoint(position, maxReach = 10) {
        let minIdx = new V3(-1,-1);
        let minDist = -1
        for(let y=0;y<this.ringCount;y++) {
            for(let x=0;x<this.axisCount;x++) {
                let pt = this.rows[idx.y][idx.x];
                /** @type {V3} */
                let transformedPoint = this.projectPoint(pt.point);

                var dist = transformedPoint.sub(position).mag();
                if(dist>maxReach) return
                if(minDist===-1) {
                    minIdx.x = x
                    minIdx.y = y
                    minDist = dist
                    return
                }
                if(minDist>=dist) {
                    minIdx.x = x
                    minIdx.y = y
                    minDist = dist
                }
            }
        }
        return minIdx
    }
    projectPoint(point) {
        return point.mult(this.scale).rot(this.rotation,'Z').add(this.position);
    }
    drawHoverPoint(idx,params) {
        let pt = this.rows[idx.y][idx.x];
        let transformedPoint = this.projectPoint(pt.point);
        this.renderer.fillCircle(
            transformedPoint,
            params.width,
            {
                ...params
            }
        );
    }
    /**
     * 
     * @param {V3} pt1 
     * @param {V3} pt2 
     * @param {*} params 
     */
    drawLink(idx1,idx2,params) {
        let pt1 = this.rows[idx1.y][idx1.x];
        let transformedPoint1 = this.projectPoint(pt1.point);
        
        let pt2 = this.rows[idx2.y][idx2.x];
        let transformedPoint2 = this.projectPoint(pt2.point);

        this.renderer.fillCircle(
            transformedPoint1,
            params.width/2 || 1,
            params
        );
        this.renderer.fillLine(
            transformedPoint1,
            transformedPoint2,
            params
        );
        this.renderer.fillCircle(
            transformedPoint2,
            params.width/2 || 1,
            params
        );
    }
}

export default class GlyphRenderer {
    /** @type {WebGLRenderer} */
    webGLRenderer;
    constructor(){
        console.log('Hello, GlyphRenderer!');

        this.webGLRenderer = new WebGLRenderer('canvas',new V3(1920,1080,1000).scale(0.75));

        this.frameCounter = new Counter(0);

        this.grid = new Grid(this.webGLRenderer,6,3)
            .setPosition(new V3(350,150))
            .setScale(V3.one.scale(50))
        ;
        this.grid.init();

        window.addEventListener('beforeunload',()=>{
            this.webGLRenderer.destroy();
        });
    }
    loop(dt, frame = 0) {
        let ms = Date.now()
        
        this.run();
        this.draw();

        let newDt = Date.now() - ms;
        //console.log(`FPS: ${1000 / newDt}`);

        requestAnimationFrame(()=>{
            this.loop(
                newDt,
                frame+1
            );
        });
    }
    async load(){
        await this.webGLRenderer.load();
    }
    run(){
        this.frameCounter.count();
    }
    async draw(){
        this.grid.draw();
        this.grid.drawLink(
            new V3(2,2),
            new V3(4,1),
            {
                color: Color.HSLToRGB(40,.75,.5).setAlpha(0.3),
                width: 15
            }
        )
        this.grid.drawHoverPoint(
            new V3(2,2),
            {
                color: Color.HSLToRGB(40,.75,.5),
                width: 15,
                edge: 0.1
            }
        )
        this.webGLRenderer.draw();
    }
}
