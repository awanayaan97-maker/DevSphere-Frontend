

import { useState } from "react";

const useCheckLogin = () => {

    const [showAlert, setShowAlert] = useState(false);

    function check(stateFn = null) {

        const token = localStorage.getItem("token");
        if (!token) {
            setShowAlert(true);
            return;
        }

        if (stateFn) {
            stateFn(true);
            return;
        }

        return
    }

    return { showAlert, setShowAlert, check };
};

export default useCheckLogin