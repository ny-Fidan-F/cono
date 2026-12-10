(() => {
    window.subscribeToViewership = function (backend, onViewerCount) {
        backend.subscribe("/topic/channelViewershipReceived", (event) => {
            if (Number.isInteger(event.viewerCount) && event.viewerCount >= 0) {
                onViewerCount(event.viewerCount);
            }
        });
    };
})();
