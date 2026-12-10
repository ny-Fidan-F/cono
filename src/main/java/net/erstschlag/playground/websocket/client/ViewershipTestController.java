package net.erstschlag.playground.websocket.client;

import net.erstschlag.playground.twitch.eventsub.events.ChannelViewershipEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Profile;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.stereotype.Controller;

/** Testeingang: nur bei aktivem Spring-Profil viewership-test verfügbar. */
@Controller
@Profile("viewership-test")
public class ViewershipTestController {
    private final ApplicationEventPublisher events;

    public ViewershipTestController(ApplicationEventPublisher events) {
        this.events = events;
    }

    @MessageMapping("/test/viewership")
    public void sendTestViewership(TestViewership request) {
        if (request == null || request.viewerCount() == null || request.viewerCount() < 0) {
            return;
        }
        events.publishEvent(new ChannelViewershipEvent(request.viewerCount(), 0));
    }

    public record TestViewership(Integer viewerCount) { }
}
