

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import useCallApi from "./useCallApi";
import useLoginChecker from "./useLoginChecker";
import { updateItemLike } from "../utils/updateLike";

export function useLikeToggle() {
    const queryClient = useQueryClient();
    const { callApi } = useCallApi();
    const { isLoggedIn } = useLoginChecker();
    const token = localStorage.getItem("token");
    const [showLikeAlert, setShowLikeAlert] = useState(false);

    const mutation = useMutation({
        mutationFn: async ({ url }) => {
            const result = await callApi(url, "PATCH", {}, token);
            if (!result?.status) throw new Error(result?.message || "Like failed");
            return result.data;
        },

        onMutate: async ({ queryKey, itemId }) => {
            if (!isLoggedIn) {
                setShowLikeAlert(true);
                throw new Error("UNAUTHENTICATED");
            }

            await queryClient.cancelQueries({ queryKey });
            const previousData = queryClient.getQueriesData({ queryKey });

            queryClient.setQueriesData({ queryKey }, (oldData) => {
                if (!oldData) return oldData;

                if (oldData.pages) {
                    return {
                        ...oldData,
                        pages: oldData.pages.map((page) =>
                            Array.isArray(page)
                                ? page.map((item) => updateItemLike(item, itemId))
                                : page
                        ),
                    };
                }

                if (Array.isArray(oldData)) {
                    return oldData.map((item) => updateItemLike(item, itemId));
                }

                if (typeof oldData === "object") {
                    if (oldData._id === itemId) {
                        return updateItemLike(oldData, itemId);
                    }

                    if (Array.isArray(oldData.userArticleData)) {
                        return {
                            ...oldData,
                            userArticleData: oldData.userArticleData.map((item) =>
                                updateItemLike(item, itemId)
                            ),
                        };
                    }

                    if (oldData.data) {
                        if (oldData.data._id === itemId) {
                            return {
                                ...oldData,
                                data: updateItemLike(oldData.data, itemId),
                            };
                        }

                        if (Array.isArray(oldData.data.userArticleData)) {
                            return {
                                ...oldData,
                                data: {
                                    ...oldData.data,
                                    userArticleData: oldData.data.userArticleData.map((item) =>
                                        updateItemLike(item, itemId)
                                    ),
                                },
                            };
                        }
                    }
                }

                return oldData;
            });

            return { previousData, queryKey };
        },

        onError: (err, _variables, context) => {
            if (err.message === "UNAUTHENTICATED") return;

            if (Array.isArray(context?.previousData)) {
                context.previousData.forEach(([exactKey, data]) => {
                    queryClient.setQueryData(exactKey, data);
                });
            }
        },

        onSettled: (_data, _error, variables) => {
            if (variables?.queryKey) {
                queryClient.invalidateQueries({ queryKey: variables.queryKey });
            }
        },
    });

    return {
        toggleLikeMutation: mutation,
        showLikeAlert,
        setShowLikeAlert,
    };
}

