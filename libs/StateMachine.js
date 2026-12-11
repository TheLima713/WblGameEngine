
import V3 from "./V3.js";

/**
 * @typedef {Object} StateParams
 * @property {string} name
 * @property {Object} [params]
 * @property {() => void} [init]
 * @property {() => void} [exec]
 * @property {(exitParams: Object) => Object} [exit]
 * @property {() => void} [draw]
 * @property {Renderer} [renderer]
 * @property {InputManager} [inputManager]
 */

export default class StateMachine {
    states = [];
    constructor(states, initialStateIndex = 0, stateChangeCallback = ()=>{}) {
        this.states = states;
        this.currState = states[initialStateIndex];
        this.stateChangeCallback = stateChangeCallback;
    }
    init(params) {
        this.currState.init(params);
    }
    run(params) {
        let nextState = this.currState.exec(params);
        
        if(nextState==='') {
            this.stateChangeCallback(this.currState,null,params);
            this.currState = null;
            return;
        }

        if(nextState!==this.currState.name) this.swap(nextState);
    }
    draw(params) {
        this.currState.draw(params);
    }
    swap(stateName) {
        let nextState = this.states.find(state=>state.name === stateName);
        
        let params = this.currState.exit();
        this.stateChangeCallback(this.currState,nextState,params);
        this.currState = nextState;
        this.currState.init(params);
    }
}

export class State {

    /**
     * @param {StateParams} config
     */
    constructor({
        name,
        params,
        init = ()=>{},
        exec = ()=>{},
        exit = (exitParams)=>{return this.params},
        draw = ()=>{},
        renderer,
        inputManager
    } = {}) {
        this.name = name;
        this.params = params;
        this.init = init.bind(this);
        this.exec = exec.bind(this);
        this.exit = exit.bind(this);
        this.draw = draw.bind(this);
        this.renderer = renderer;
        this.inputManager = inputManager;
        return this;
    }
}
