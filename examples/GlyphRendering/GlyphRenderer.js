import WebGLRenderer from "../../libs/WebGLRenderer.js";
import InputManager from "../../libs/InputManager.js";
import Counter from "../../libs/Counter.js";
import Color from "../../libs/Color.js";
import V3 from "../../libs/V3.js";

var hexGlyphs = {
    "b": {
        "path": [
            new V3(1,1,0),
            new V3(5,0,0),
            new V3(5,1,0),
        ]
    },
    "d": {
        "path": [
            new V3(1,1,0),
            new V3(5,0,0),
            new V3(3,1,0),
        ]
    },
    "q": {
        "path": [
            new V3(4,1,0),
            new V3(5,0,0),
            new V3(3,1,0),
        ]
    },
    "p": {
        "path": [
            new V3(4,1,0),
            new V3(5,0,0),
            new V3(5,1,0),
        ]
    },
}

class Grid {
    /** @type {WebGLRenderer} */
    renderer;
    position = V3.zero;
    scale = V3.one;
    rotation = 0;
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
                        -y * Math.sin(ang)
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
        var minIdx = new V3(-1,-1);
        var minDist = -1
        for(let y=0;y<this.ringCount;y++) {
            for(let x=0;x<this.axisCount;x++) {
                
                let pt = this.rows[y][x];
                /** @type {V3} */
                let transformedPoint = this.projectPoint(pt.point);

                let dist = transformedPoint.sub(position).mag();
                if(dist>maxReach) continue;

                if(minDist===-1 || minDist>=dist) {
                    minIdx = new V3(x,y);
                    minDist = dist;
                }
            }
        }
        return minIdx
    }
    projectPoint(point) {
        return point.mult(this.scale).rot(this.rotation,'Z').add(this.position);
    }
    drawHoverPoint(idx,params) {
        if(idx.y<0 || idx.x<0) return;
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
     * @param {V3} idx1 
     * @param {V3} idx2 
     * @param {*} params 
     */
    drawLink(idx1,idx2,params) {
        if(
            [idx1.x,idx1.y,idx2.x,idx2.y]
            .some(num=>num===-1)
        ) return;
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
    /** @type {InputManager} */
    inputManager;
    /** @type {V3} */
    hoverPointBuffer;
    /** @type {Counter} */
    debounceTimer;
    /** @type {Color} */
    linkColor;

    linkedPoints = [];
    constructor(){
        console.log('Hello, GlyphRenderer!');

        this.webGLRenderer = new WebGLRenderer('canvas',new V3(1920,1080,1000).scale(0.75));
        this.inputManager = new InputManager('canvas');

        this.frameCounter = new Counter(0);
        this.debounceTimer = new Counter(10);
        this.hoverPointBuffer = new V3(-1,-1);

        this.linkColor = Color.HSLToRGB(160,.75,.5);

        this.grid = new Grid(this.webGLRenderer,6,3)
            .setPosition(new V3(350,150))
            .setScale(V3.one.scale(50))
            .setRotation(30)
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
        let mouse = this.inputManager.mouse;
        this.hoverPointBuffer = this.grid.getClosestPoint(mouse.position, 20);
        let isHovering = !this.hoverPointBuffer.equals(new V3(-1,-1));
        
        if(this.debounceTimer.over()) {
            if(mouse.leftClick && isHovering) {
                this.linkedPoints.push(this.hoverPointBuffer);
                this.debounceTimer.reset();
            }
            if(this.inputManager.keyboard['z']) {
                this.linkedPoints.pop();
                this.debounceTimer.reset();
            }
            if(this.inputManager.keyboard['x']) {
                this.linkedPoints.push(new V3(-1,-1))
                this.debounceTimer.reset();
            }
            if(this.inputManager.keyboard['c']) {
                let list = '[\n';
                this.linkedPoints.forEach(point=>list += `\tnew V3(${point.x},${point.y},${point.z}),\n`)
                list += ']';
                console.log(list);
                this.debounceTimer.reset();
            }
        }


        let displayIndex = Object.keys(hexGlyphs)[Math];
        this.frameCounter.count();
        this.debounceTimer.count();
    }
    getWaveDiff(base = 1,amp = 1,freq = 1,off = 0) {
        let wave = amp * Math.sin(off + this.frameCounter.currValue * freq);
        return base + wave;
    }
    drawLinkedPoints(arr) {
        let len = this.linkedPoints.length;
        if(len<1) return;

        let prev = this.linkedPoints[0];
        let curr;
        for(let i=1;i<len;i++) {
            curr = this.linkedPoints[i];

            this.grid.drawLink(
                prev,
                curr,
                {
                    color: this.linkColor,
                    width: this.getWaveDiff(15,3,1/10,i)
                }
            );
            prev = curr;
        }

        let last = this.linkedPoints[len-1];
        this.grid.drawLink(
            last,
            this.hoverPointBuffer,
            {
                color: this.linkColor.scale(.75),
                width: this.getWaveDiff(10,1,1/10)
            }
        );
    }
    async draw(){
        this.webGLRenderer.fill()

        this.drawLinkedPoints();

        this.grid.draw();

        this.webGLRenderer.draw();
    }
}
