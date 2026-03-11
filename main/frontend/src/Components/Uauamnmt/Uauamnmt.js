import React from 'react'
import maintenace from './image/maintenace.png'


function Uauamnmt() {
    return (
        <div className='d-flex justify-content-center align-items-center position-relative' style={{ width: "100%", height: "90vh" }}>
            <img src={maintenace} alt='Maintenace' width="50%" style={{ opacity: "0.5" }} />
            <div class="position-absolute top-50 start-50">
                <h1 className="text-center" style={{ fontSize: "72px", transform: "translate(-50%, -50%)", fontWeight: "900", fontFamily: "\"Nunito\", sans-serif" }}>Under <br />Construction</h1>
            </div>
        </div>
    )
}

export default Uauamnmt