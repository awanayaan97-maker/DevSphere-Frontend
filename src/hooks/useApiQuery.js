

import { useState } from "react";
import useCallApi from "./useCallApi"
import { useQuery } from '@tanstack/react-query';

const EMPTY_DATA = [];

function useApiQuery({
    url,
    type,
    data = [],
    isAuthorized = false,
    enabled = true,
    staleTime = 1000 * 60 * 5,
    gcTime = 1000 * 60 * 30,
    queryKey: customQueryKey
}) {

    const token = localStorage.getItem("token");
    const { callApi } = useCallApi();
    const [error, setError] = useState()

    const getData = async () => {
        setError(null);
        const result = await callApi(url, type, data, token);
        if (!result.status) {
            const errMsg = result?.message || "Something went wrong";
            setError(errMsg);
            throw new Error(errMsg);
        }

        return result.data
    }

    const isEnabled = Boolean(url) && (isAuthorized ? Boolean(token) : true) && enabled;
    const queryKey = customQueryKey || [url, token ? token.slice(-10) : "guest"];

    const queryResult = useQuery({
        queryKey,
        queryFn: getData,
        enabled: isEnabled,
        staleTime,
        gcTime,
        retry: 1,
        retryOnMount: false
    });

    const isReallyLoading = queryResult.isLoading;
    return {
        ...queryResult,
        isLoading: isReallyLoading,
        data: queryResult.data ?? EMPTY_DATA,
        error,
        setError,
        queryKey,
    };
}

export default useApiQuery