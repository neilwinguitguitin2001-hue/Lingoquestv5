import React from 'react';
export type RegistrationIdentity={firstName:string;lastName:string;middleName:string;contactNumber:string};
export function RegistrationIdentityFields({role,value,onChange}:{role:'student'|'teacher'|'principal';value:RegistrationIdentity;onChange:(value:RegistrationIdentity)=>void}) {
 const fields=[['firstName','First name','given-name'],['lastName','Last name','family-name'],['middleName','Middle name','additional-name'],['contactNumber','Contact number','tel']] as const;
 return <fieldset className="lq-reg-group"><legend>Personal information</legend><div className="grid gap-3 sm:grid-cols-2">
  {fields.map(([key,label,autoComplete])=><div key={key}>
   <label htmlFor={`${role}-${key}`}>{label} {key==='middleName'||key==='contactNumber'?<span className="font-normal text-slate-300">(optional)</span>:null}</label>
   <input id={`${role}-${key}`} name={key} type={key==='contactNumber'?'tel':'text'} autoComplete={autoComplete} required={key==='firstName'||key==='lastName'} maxLength={key==='contactNumber'?25:50}
    value={value[key]} onChange={event=>onChange({...value,[key]:event.target.value})}
    aria-describedby={key==='contactNumber'?`${role}-contact-help`:undefined}
    className="w-full rounded-xl border border-[#193B66] bg-[#07172C] px-3.5 py-2 text-xs text-white outline-none focus:border-emerald-400"/>
  </div>)}
  <p id={`${role}-contact-help`} className="lq-reg-hint col-span-full">Use your email for verification and password recovery. Adding a contact number does not enable SMS.</p></div>
 </fieldset>;
}
