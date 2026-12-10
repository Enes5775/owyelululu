// Input buffering and acceleration are shared by the house and dream controllers.
export class PlayerMotion {
  x=0;
  z=0;
  height=0;
  vertical=0;
  groundedFor=1;
  jumpBuffer=0;
  bonus=0;

  jump() { this.jumpBuffer=.14; }

  stop() {
    this.x=this.z=this.jumpBuffer=this.bonus=0;
  }

  step(dt,keys,yaw,crouched,walkSpeed,sprintSpeed,jumpSpeed) {
    const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
    const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    const sprint=!crouched && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
    const wasGrounded=this.height===0;
    if(wasGrounded) this.groundedFor+=dt;
    if(wasGrounded && this.jumpBuffer>0 && !crouched) {
      this.bonus=sprint && forward>0 && this.groundedFor<.16 ? Math.min(.65,this.bonus+.22) : 0;
      this.vertical=jumpSpeed;
      this.jumpBuffer=0;
    }
    this.jumpBuffer=Math.max(0,this.jumpBuffer-dt);
    this.vertical-=13.5*dt;
    this.height=Math.max(0,this.height+this.vertical*dt);
    if(this.height===0) {
      if(!wasGrounded) this.groundedFor=0;
      this.vertical=0;
      if(this.groundedFor>.16) this.bonus=0;
    }
    const speed=(crouched ? 1.28 : sprint ? sprintSpeed+this.bonus : walkSpeed)/Math.max(1,Math.hypot(forward,side));
    const ease=1-Math.exp(-(this.height>0 ? 6 : 20)*dt);
    this.x+=((side*Math.cos(yaw)-forward*Math.sin(yaw))*speed-this.x)*ease;
    this.z+=((-side*Math.sin(yaw)-forward*Math.cos(yaw))*speed-this.z)*ease;
  }
}
